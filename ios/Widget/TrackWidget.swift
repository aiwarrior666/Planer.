import ActivityKit
import AppIntents
import SwiftUI
import WidgetKit

struct Eintrag: TimelineEntry {
    let date: Date
    let stand: Stand?
}

/// Ein Eintrag genügt: Notizen hängen nicht am Tag (die Zahlen im „Überblick“ zeigen den Stand vom letzten Speichern, „heute dran“ also bis zum nächsten Öffnen). Neu gezeichnet wird, sobald die App einen neuen Stand speichert, ein Kurzbefehl eine Notiz vormerkt oder im Widget abgehakt wird.
struct Quelle: TimelineProvider {
    func placeholder(in context: Context) -> Eintrag { Eintrag(date: Date(), stand: .beispiel) }

    func getSnapshot(in context: Context, completion: @escaping (Eintrag) -> Void) {
        completion(Eintrag(date: Date(), stand: context.isPreview ? .beispiel : Ablage.lesen()))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<Eintrag>) -> Void) {
        // Um Mitternacht einmal neu: Dann fällt im „Überblick“ das Gym von gestern weg (siehe UeberblickWidgetAnsicht)
        let morgen = Calendar.current.startOfDay(for: Date().addingTimeInterval(86400))
        completion(Timeline(entries: [Eintrag(date: Date(), stand: Ablage.lesen())], policy: .after(morgen)))
    }
}

struct NotizenWidgetAnsicht: View {
    @Environment(\.widgetFamily) private var groesse
    let eintrag: Eintrag

    var body: some View {
        let f = widgetFarben(eintrag.stand)   // ab 3.6 immer dunkel, ab 4.0 Grund nach seiner Wahl (Schwarz oder Graphit)
        Group {
            if groesse == .accessoryRectangular || groesse == .accessoryCircular {
                // Sperrbildschirm (ab 2.0)
                NotizenSperr(notizen: eintrag.stand?.nz ?? [], zahl: eintrag.stand?.nn ?? eintrag.stand?.nz?.count ?? 0, rund: groesse == .accessoryCircular)
                    .widgetURL(URL(string: "planerpunkt://neu/notizen"))
            } else if let stand = eintrag.stand {
                // Zeilen je Größe: klein und mittel 3, groß 9
                NotizenAnsicht(notizen: stand.nz ?? [], zeilen: groesse == .systemLarge ? 9 : 3, knoepfe: groesse != .systemSmall, f: f)
                    // Ab 1.5: Ein Tipp neben Kreis und Knöpfe öffnet den Planer bei den Notizen (auf Heute stehen seit v132 keine mehr)
                    .widgetURL(URL(string: "planerpunkt://neu/notizen"))
                    .environment(\.colorScheme, .dark)
            } else {
                Leer(f: f)
            }
        }
        .containerBackground(for: .widget) { WidgetGrund(f: f) }
    }
}

struct NotizenWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "notizen", provider: Quelle()) { NotizenWidgetAnsicht(eintrag: $0) }
            .configurationDisplayName("Notizen")
            .description("Deine neuesten Notizen. Der Kreis hakt ab, ohne die App zu öffnen.")
            .supportedFamilies([.systemSmall, .systemMedium, .systemLarge, .accessoryRectangular, .accessoryCircular])
    }
}

struct UeberblickWidgetAnsicht: View {
    @Environment(\.widgetFamily) private var groesse
    let eintrag: Eintrag

    var body: some View {
        let f = widgetFarben(eintrag.stand)   // ab 3.6 immer dunkel, ab 4.0 Grund nach seiner Wahl (Schwarz oder Graphit)
        // „heute dran“ oder „heute erledigt“ gilt nur am Tag des Stands: Ist er von gestern, fehlt die Zeile Gym, bis die App wieder offen war
        let heute = eintrag.stand?.tage.first?.d == Ablage.tag(eintrag.date)
        let zahlen = (eintrag.stand?.zahlen ?? []).filter { heute || $0.b != "training" }
        Group {
            if groesse == .accessoryRectangular { UeberblickSperr(zahlen: zahlen) } else { UeberblickAnsicht(zahlen: zahlen, klein: groesse == .systemSmall, f: f).environment(\.colorScheme, .dark) }
        }
        .containerBackground(for: .widget) { WidgetGrund(f: f) }
    }
}

/// Ab 1.2: Zahlen statt Notizen. Gezeichnet wird mit demselben Stand; die Web-App schickt ihn nach jedem Speichern (Gym heute dran oder erledigt, Gewicht, Laufen, Vermögen).
struct UeberblickWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "ueberblick", provider: Quelle()) { UeberblickWidgetAnsicht(eintrag: $0) }
            .configurationDisplayName("Überblick")
            .description("Gym, Gewicht, Laufen und mehr auf einen Blick.")
            .supportedFamilies([.systemSmall, .systemMedium, .accessoryRectangular])
    }
}

struct TagEintrag: TimelineEntry {
    let date: Date
    let stand: Stand?
    let termine: [WidgetTermin]?
}

/// Großes Widget „Notizen & Kalender“ (ab 1.4). Die Termine liest es selbst aus dem Kalender (Tagesblick), sonst aus der Ablage der App.
/// Neu gezeichnet wird, sobald ein Termin von heute beginnt oder endet (dann rückt die Liste weiter), spätestens nach einer Stunde (Änderungen im Kalender
/// von außen) und um Mitternacht; dazu, sobald die App einen neuen Stand oder neue Termine ablegt und wenn im Widget eine Notiz abgehakt wird.
struct TagQuelle: TimelineProvider {
    func placeholder(in context: Context) -> TagEintrag { TagEintrag(date: Date(), stand: .beispiel, termine: Tagesblick.beispiel(Date())) }

    func getSnapshot(in context: Context, completion: @escaping (TagEintrag) -> Void) {
        completion(context.isPreview ? placeholder(in: context) : TagEintrag(date: Date(), stand: Ablage.lesen(), termine: Tagesblick.lesen()))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<TagEintrag>) -> Void) {
        let jetzt = Date(), stand = Ablage.lesen(), termine = Tagesblick.lesen(jetzt)
        let morgen = Calendar.current.startOfDay(for: jetzt.addingTimeInterval(86400))
        let neu = min(morgen, jetzt.addingTimeInterval(3600))
        var zeiten = Set<Double>()
        for t in termine ?? [] where !t.g {
            for z in [t.s, t.e] where z > jetzt.timeIntervalSince1970 && z < neu.timeIntervalSince1970 { zeiten.insert(z) }
        }
        let spaeter = zeiten.sorted().map { TagEintrag(date: Date(timeIntervalSince1970: $0), stand: stand, termine: termine) }
        completion(Timeline(entries: [TagEintrag(date: jetzt, stand: stand, termine: termine)] + spaeter, policy: .after(neu)))
    }
}

struct TagWidgetAnsicht: View {
    let eintrag: TagEintrag

    var body: some View {
        let f = widgetFarben(eintrag.stand)   // ab 3.6 immer dunkel, ab 4.0 Grund nach seiner Wahl (Schwarz oder Graphit)
        TagAnsicht(notizen: eintrag.stand?.nz ?? [], termine: eintrag.termine, jetzt: eintrag.date, f: f, pflichten: eintrag.stand.flatMap { Ablage.heutig($0, eintrag.date) })
            .environment(\.colorScheme, .dark)
            .containerBackground(for: .widget) { WidgetGrund(f: f) }
    }
}

struct TagWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "tag", provider: TagQuelle()) { TagWidgetAnsicht(eintrag: $0) }
            .configurationDisplayName("Notizen & Kalender")
            .description("Oben deine neuesten Notizen, darunter deine Termine von heute bis übermorgen.")
            .supportedFamilies([.systemLarge])
    }
}

/// Widget „Pflichten“ (ab 3.1, v236): Stand der Pflichten des Tages, abhaken ohne die App. Dieselbe Quelle wie „Notizen“ (neu um Mitternacht und nach jedem Stand).
struct PflichtenWidgetAnsicht: View {
    let eintrag: Eintrag

    var body: some View {
        let f = widgetFarben(eintrag.stand)   // ab 3.6 immer dunkel, ab 4.0 Grund nach seiner Wahl (Schwarz oder Graphit)
        PflichtenAnsicht(stand: eintrag.stand, jetzt: eintrag.date, f: f)
            .widgetURL(URL(string: "planerpunkt://neu/heute"))
            .environment(\.colorScheme, .dark)
            .containerBackground(for: .widget) { WidgetGrund(f: f) }
    }
}

struct PflichtenWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "pflichten", provider: Quelle()) { PflichtenWidgetAnsicht(eintrag: $0) }
            .configurationDisplayName("Pflichten")
            .description("Wie weit deine Pflichten von heute erledigt sind. Der Kreis hakt ab, ohne die App zu öffnen.")
            .supportedFamilies([.systemSmall, .systemMedium])
    }
}

/// Nächster Termin auf dem Sperrbildschirm (ab 2.0): rechteckig mit Titel und Uhrzeit, als Zeile über der Uhr kurz. Dieselbe Quelle wie das große Widget.
struct TerminSperrAnsicht: View {
    @Environment(\.widgetFamily) private var groesse
    let eintrag: TagEintrag

    var body: some View {
        TerminSperr(termine: eintrag.termine, jetzt: eintrag.date, zeile: groesse == .accessoryInline)
            .widgetURL(URL(string: "planerpunkt://neu/kalender"))
            .containerBackground(for: .widget) { Color.clear }
    }
}

struct TerminSperrWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "termine", provider: TagQuelle()) { TerminSperrAnsicht(eintrag: $0) }
            .configurationDisplayName("Nächster Termin")
            .description("Dein nächster Termin aus dem Kalender.")
            .supportedFamilies([.accessoryRectangular, .accessoryInline])
    }
}

/// Laufendes Training (ab 2.0): Sperrbildschirm und, auf iPhones mit Dynamic Island, oben in der Insel. Ein Tipp öffnet das Training.
struct TrainingAktivitaet: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: TrainingAttribute.self) { context in
            TrainingAnsicht(z: context.state, f: Farben(dunkel: true))
                .activityBackgroundTint(Color.black.opacity(0.78))
                .activitySystemActionForegroundColor(Color.white)
                .widgetURL(URL(string: "planerpunkt://neu/training"))
        } dynamicIsland: { context in
            let z = context.state, f = Farben(dunkel: true)
            return DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    VStack(alignment: .leading, spacing: 2) {
                        Text(z.ue).font(.system(size: 16, weight: .semibold)).lineLimit(1)
                        Text(TrainingAnsicht.zeile(z)).font(.system(size: 13)).foregroundColor(f.blass).lineLimit(1)
                    }
                }
                DynamicIslandExpandedRegion(.trailing) {
                    if let p = z.pause {
                        Text(timerInterval: p...Date.distantFuture, countsDown: false).font(.system(size: 22, weight: .semibold)).monospacedDigit()
                            .multilineTextAlignment(.trailing).frame(width: 76, alignment: .trailing)
                    }
                }
                DynamicIslandExpandedRegion(.bottom) {
                    Text(z.titel + " · " + z.nr).font(.system(size: 12)).foregroundColor(f.blass).lineLimit(1)
                }
            } compactLeading: {
                Image(systemName: "dumbbell.fill").foregroundColor(f.gruen)
            } compactTrailing: {
                Text(timerInterval: (z.pause ?? z.start)...Date.distantFuture, countsDown: false).monospacedDigit().frame(width: 44)
            } minimal: {
                Image(systemName: "dumbbell.fill").foregroundColor(f.gruen)
            }
            .widgetURL(URL(string: "planerpunkt://neu/training"))
        }
    }
}

/// Knöpfe im Kontrollzentrum, auf dem Sperrbildschirm und (wo es ihn gibt) für die Aktionstaste (ab 2.0, iOS 18):
/// Notiz, Ausgabe und Termin öffnen die Schnelleingabe wie die Knöpfe im Widget.
func schnellKnopf(_ art: String, _ titel: String, _ bild: String) -> some ControlWidgetConfiguration {
    StaticControlConfiguration(kind: "de.trackapp.planer.schnell." + art) {
        ControlWidgetButton(action: SchnellOeffnen(art)) { Label(titel, systemImage: bild) }
    }
    .displayName(LocalizedStringResource(stringLiteral: titel))
    .description(LocalizedStringResource(stringLiteral: titel + " in Track. eintragen"))
}

struct NotizKnopf: ControlWidget {
    var body: some ControlWidgetConfiguration { schnellKnopf("notiz", "Notiz", "square.and.pencil") }
}

struct AusgabeKnopf: ControlWidget {
    var body: some ControlWidgetConfiguration { schnellKnopf("ausgabe", "Ausgabe", "eurosign.circle") }
}

struct TerminKnopf: ControlWidget {
    var body: some ControlWidgetConfiguration { schnellKnopf("termin", "Termin", "calendar.badge.plus") }
}

@main
struct TrackWidgets: WidgetBundle {
    var body: some Widget {
        NotizenWidget()
        UeberblickWidget()
        TagWidget()
        PflichtenWidget()
        TerminSperrWidget()
        TrainingAktivitaet()
        NotizKnopf()
        AusgabeKnopf()
        TerminKnopf()
    }
}
