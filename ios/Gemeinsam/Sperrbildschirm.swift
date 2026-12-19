import SwiftUI
import WidgetKit

// Sperrbildschirm (ab 2.0): das laufende Training als Live-Aktivität und kleine Widgets (Notizen, nächster Termin, Überblick).
// Liegt in beiden Zielen: im Widget und in der App, die alles mit „-sperrbild“ für das Bild aus dem Simulator zeigt.

/// Laufendes Training auf dem Sperrbildschirm: links Einheit mit Gesamtzeit, Übung, Satz und Empfehlung, rechts groß die Pause seit dem letzten Satz.
/// Beide Uhren zählt iOS selbst weiter (Text mit Zeitspanne), die App muss dafür nicht laufen.
struct TrainingAnsicht: View {
    let z: TrainingAttribute.ContentState
    let f: Farben

    var body: some View {
        HStack(alignment: .center, spacing: 12) {
            VStack(alignment: .leading, spacing: 3) {
                HStack(spacing: 6) {
                    Circle().fill(f.gruen).frame(width: 7, height: 7)
                    Text(z.titel).font(.system(size: 13, weight: .semibold)).foregroundColor(f.blass).lineLimit(1)
                    Text(timerInterval: z.start...Date.distantFuture, countsDown: false).font(.system(size: 13)).monospacedDigit().foregroundColor(f.blass)
                        .frame(width: 62, alignment: .leading)
                }
                Text(z.ue).font(.system(size: 19, weight: .semibold)).foregroundColor(f.schrift).lineLimit(1)
                Text(TrainingAnsicht.zeile(z)).font(.system(size: 14)).foregroundColor(f.schrift.opacity(0.85)).lineLimit(1)
            }
            Spacer(minLength: 0)
            VStack(alignment: .trailing, spacing: 1) {
                Text(z.pause == nil ? z.nr : "Pause").font(.system(size: 12)).foregroundColor(f.blass).lineLimit(1)
                if let p = z.pause {
                    Text(timerInterval: p...Date.distantFuture, countsDown: false).font(.system(size: 30, weight: .semibold)).monospacedDigit()
                        .foregroundColor(f.schrift).multilineTextAlignment(.trailing).frame(width: 96, alignment: .trailing)
                }
            }
        }
        .padding(.horizontal, 18).padding(.vertical, 14)
    }

    /// „Satz 2 von 3 · 85 kg × 8“
    static func zeile(_ z: TrainingAttribute.ContentState) -> String {
        let teile = [z.satz, z.emp].filter { !$0.isEmpty }
        return teile.isEmpty ? z.nr : teile.joined(separator: " · ")
    }
}

/// Notizen auf dem Sperrbildschirm: rechteckig die ersten zwei, rund die Zahl
struct NotizenSperr: View {
    let notizen: [Stand.Notiz]
    let zahl: Int
    let rund: Bool

    var body: some View {
        if rund {
            ZStack {
                AccessoryWidgetBackground()
                VStack(spacing: 0) {
                    Image(systemName: "note.text").font(.system(size: 12, weight: .semibold))
                    Text("\(zahl)").font(.system(size: 20, weight: .semibold)).monospacedDigit()
                }
            }
        } else {
            VStack(alignment: .leading, spacing: 1) {
                Text("Notizen").font(.system(size: 13, weight: .semibold)).widgetAccentable()
                if notizen.isEmpty {
                    Text("Keine Notizen").font(.system(size: 13)).foregroundStyle(.secondary)
                } else {
                    ForEach(Array(notizen.prefix(2)), id: \.id) { Text($0.x).font(.system(size: 13)).lineLimit(1) }
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        }
    }
}

/// Nächster Termin auf dem Sperrbildschirm: der nächste mit Uhrzeit, der noch nicht vorbei ist (heute bis übermorgen), sonst ein ganztägiger von heute
struct TerminSperr: View {
    let termine: [WidgetTermin]?
    let jetzt: Date
    let zeile: Bool     // in der Zeile über der Uhr

    private static let uhr: DateFormatter = { let d = DateFormatter(); d.locale = Locale(identifier: "de_DE"); d.dateFormat = "HH:mm"; return d }()

    static func naechster(_ termine: [WidgetTermin], _ jetzt: Date) -> (WidgetTermin, String)? {
        let kal = Calendar.current, n = jetzt.timeIntervalSince1970, morgen = kal.startOfDay(for: jetzt).addingTimeInterval(86400).timeIntervalSince1970
        if let t = termine.filter({ !$0.g && $0.e > n }).min(by: { $0.s < $1.s }) {
            let tag = t.s < morgen ? "" : t.s < morgen + 86400 ? "Morgen " : "Übermorgen "
            let zeit = t.s <= n ? "jetzt bis " + uhr.string(from: Date(timeIntervalSince1970: t.e)) : tag + uhr.string(from: Date(timeIntervalSince1970: t.s)) + "–" + uhr.string(from: Date(timeIntervalSince1970: t.e))
            return (t, zeit)
        }
        if let t = termine.first(where: { $0.g && $0.s < morgen && $0.e > n }) { return (t, "ganztägig") }
        return nil
    }

    var body: some View {
        let treffer = termine.flatMap { TerminSperr.naechster($0, jetzt) }
        if zeile {
            // Über der Uhr nur eine kurze Zeile: „15:00 Zahnarzt“
            if let tr = treffer {
                Text((tr.0.g ? "" : tr.0.s <= jetzt.timeIntervalSince1970 ? "Jetzt " : TerminSperr.uhr.string(from: Date(timeIntervalSince1970: tr.0.s)) + " ") + tr.0.t)
            } else {
                Text(termine == nil ? "Kalender in Track. erlauben" : "Keine Termine")
            }
        } else {
            VStack(alignment: .leading, spacing: 1) {
                if let tr = treffer {
                    Text(tr.0.t.isEmpty ? "Ohne Titel" : tr.0.t).font(.system(size: 15, weight: .semibold)).lineLimit(2).widgetAccentable()
                    Text(tr.1).font(.system(size: 13)).monospacedDigit().foregroundStyle(.secondary).lineLimit(1)
                } else {
                    Text("Kalender").font(.system(size: 13, weight: .semibold)).widgetAccentable()
                    Text(termine == nil ? "Öffne Track. und erlaube den Kalender." : "Keine Termine bis übermorgen").font(.system(size: 13)).foregroundStyle(.secondary).lineLimit(2)
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        }
    }
}

/// Überblick auf dem Sperrbildschirm: die ersten zwei Zahlen aus der Wahl in den Einstellungen → Widget
struct UeberblickSperr: View {
    let zahlen: [Stand.Zahl]

    var body: some View {
        VStack(alignment: .leading, spacing: 2) {
            if zahlen.isEmpty { Text("Öffne Track.").font(.system(size: 13)).foregroundStyle(.secondary) }
            ForEach(Array(zahlen.prefix(2).enumerated()), id: \.offset) { _, z in
                HStack(spacing: 6) {
                    Text(z.t).font(.system(size: 13)).foregroundStyle(.secondary).lineLimit(1)
                    Spacer(minLength: 2)
                    Text(z.w).font(.system(size: 14, weight: .semibold)).lineLimit(1).widgetAccentable()
                }
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}
