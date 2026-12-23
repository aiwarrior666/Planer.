import SwiftUI
import WidgetKit

// Kleine Widgets für den Sperrbildschirm: Notizen und nächster Termin. Liegt in beiden Zielen, die App zeigt sie mit „-widgetbild“.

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
                    Image(systemName: "checkmark.circle").font(.system(size: 12, weight: .semibold))
                    Text("\(zahl)").font(.system(size: 20, weight: .semibold)).monospacedDigit()
                }
            }
        } else {
            VStack(alignment: .leading, spacing: 1) {
                Text("Notizen").font(.system(size: 13, weight: .semibold)).widgetAccentable()
                if notizen.isEmpty {
                    Text("Alles erledigt").font(.system(size: 13)).foregroundStyle(.secondary)
                } else {
                    ForEach(Array(notizen.prefix(2)), id: \.id) { Text($0.x).font(.system(size: 13)).lineLimit(1) }
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        }
    }
}

/// Nächster Termin auf dem Sperrbildschirm; Termine mit Uhrzeit gehen ganztägigen vor
struct TerminSperr: View {
    let termine: [WidgetTermin]?
    let jetzt: Date
    let zeile: Bool     // in der Zeile über der Uhr

    var body: some View {
        let l = Tagesblick.naechste(termine ?? [], jetzt), z = l.first(where: { !$0.termin.g }) ?? l.first
        let wann = z.map { [$0.tag, $0.zeit].filter { !$0.isEmpty }.joined(separator: " ") } ?? ""
        if zeile {
            Text(z.map { wann + " " + $0.termin.t } ?? (termine == nil ? "Kalender verbinden" : "Keine Termine"))
        } else {
            VStack(alignment: .leading, spacing: 1) {
                Text(z.map { $0.termin.t.isEmpty ? "Ohne Titel" : $0.termin.t } ?? "Kalender").font(.system(size: 15, weight: .semibold)).lineLimit(2).widgetAccentable()
                Text(z != nil ? wann : termine == nil ? "Öffne Planer. und verbinde ihn." : "Keine Termine").font(.system(size: 13)).monospacedDigit().foregroundStyle(.secondary).lineLimit(2)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        }
    }
}
