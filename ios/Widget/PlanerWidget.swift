import AppIntents
import SwiftUI
import WidgetKit

struct Eintrag: TimelineEntry {
    let date: Date
    let stand: Stand?
    let termine: [WidgetTermin]?
}

/// Eine Quelle für alle Widgets. Neu gezeichnet wird, sobald ein Termin von heute beginnt oder endet (dann rückt die Liste weiter), spätestens nach einer Stunde
/// (Änderungen im Kalender von außen) und um Mitternacht; dazu, sobald die App etwas Neues ablegt oder im Widget eine Notiz abgehakt wird.
struct Quelle: TimelineProvider {
    func placeholder(in context: Context) -> Eintrag { Eintrag(date: Date(), stand: .beispiel, termine: Tagesblick.beispiel(Date())) }

    func getSnapshot(in context: Context, completion: @escaping (Eintrag) -> Void) {
        completion(context.isPreview ? placeholder(in: context) : Eintrag(date: Date(), stand: Ablage.lesen(), termine: Tagesblick.lesen()))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<Eintrag>) -> Void) {
        let jetzt = Date(), stand = Ablage.lesen(), termine = Tagesblick.lesen(jetzt), kalender = Tagesblick.kalender
        let morgen = kalender.date(byAdding: .day, value: 1, to: kalender.startOfDay(for: jetzt)) ?? jetzt.addingTimeInterval(86400)
        let neu = min(morgen, jetzt.addingTimeInterval(3600))
        var zeiten = Set<Double>()
        for t in termine ?? [] where !t.g {
            for z in [t.s, t.e] where z > jetzt.timeIntervalSince1970 && z < neu.timeIntervalSince1970 { zeiten.insert(z) }
        }
        let spaeter = zeiten.sorted().map { Eintrag(date: Date(timeIntervalSince1970: $0), stand: stand, termine: termine) }
        completion(Timeline(entries: [Eintrag(date: jetzt, stand: stand, termine: termine)] + spaeter, policy: .after(neu)))
    }
}

// MARK: Kalender

struct KalenderWidgetAnsicht: View {
    @Environment(\.widgetFamily) private var groesse
    let eintrag: Eintrag

    var body: some View {
        let f = Farben(eintrag.stand)
        Group {
            switch groesse {
            case .systemLarge: KalenderGross(termine: eintrag.termine, jetzt: eintrag.date, f: f)
            case .systemMedium: KalenderMittel(termine: eintrag.termine, jetzt: eintrag.date, f: f)
            default: KalenderKlein(termine: eintrag.termine, jetzt: eintrag.date, f: f)
            }
        }
        .widgetURL(Ziel.kalender)
        .environment(\.colorScheme, .dark)
        .containerBackground(for: .widget) { WidgetGrund(f: f) }
    }
}

struct KalenderWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "kalender", provider: Quelle()) { KalenderWidgetAnsicht(eintrag: $0) }
            .configurationDisplayName("Kalender")
            .description("Deine nächsten Termine, groß mit dem ganzen Monat.")
            .supportedFamilies([.systemSmall, .systemMedium, .systemLarge])
    }
}

// MARK: Notizen

struct NotizenWidgetAnsicht: View {
    @Environment(\.widgetFamily) private var groesse
    let eintrag: Eintrag

    var body: some View {
        let f = Farben(eintrag.stand), notizen = eintrag.stand?.nz ?? [], zahl = eintrag.stand?.nn ?? notizen.count
        Group {
            if groesse == .accessoryRectangular || groesse == .accessoryCircular {
                NotizenSperr(notizen: notizen, zahl: zahl, rund: groesse == .accessoryCircular)
            } else {
                NotizenAnsicht(notizen: notizen, zahl: zahl, jetzt: eintrag.date, klein: groesse == .systemSmall, f: f).environment(\.colorScheme, .dark)
            }
        }
        .widgetURL(Ziel.notizen)
        .containerBackground(for: .widget) { WidgetGrund(f: f) }
    }
}

struct NotizenWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "notizen", provider: Quelle()) { NotizenWidgetAnsicht(eintrag: $0) }
            .configurationDisplayName("Notizen")
            .description("Deine Notizen. Der Kreis hakt ab, ohne die App zu öffnen.")
            .supportedFamilies([.systemSmall, .systemMedium, .systemLarge, .accessoryRectangular, .accessoryCircular])
    }
}

// MARK: Beides

struct KombiWidgetAnsicht: View {
    let eintrag: Eintrag

    var body: some View {
        let f = Farben(eintrag.stand), notizen = eintrag.stand?.nz ?? []
        KombiAnsicht(notizen: notizen, zahl: eintrag.stand?.nn ?? notizen.count, termine: eintrag.termine, jetzt: eintrag.date, f: f)
            .widgetURL(Ziel.kalender)
            .environment(\.colorScheme, .dark)
            .containerBackground(for: .widget) { WidgetGrund(f: f) }
    }
}

struct KombiWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "kombi", provider: Quelle()) { KombiWidgetAnsicht(eintrag: $0) }
            .configurationDisplayName("Kalender & Notizen")
            .description("Woche, nächste Termine und Notizen auf einen Blick.")
            .supportedFamilies([.systemLarge])
    }
}

// MARK: Sperrbildschirm und Kontrollzentrum

struct TerminSperrAnsicht: View {
    @Environment(\.widgetFamily) private var groesse
    let eintrag: Eintrag

    var body: some View {
        TerminSperr(termine: eintrag.termine, jetzt: eintrag.date, zeile: groesse == .accessoryInline)
            .widgetURL(Ziel.kalender)
            .containerBackground(for: .widget) { Color.clear }
    }
}

struct TerminSperrWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "termine", provider: Quelle()) { TerminSperrAnsicht(eintrag: $0) }
            .configurationDisplayName("Nächster Termin")
            .description("Dein nächster Termin aus dem Kalender.")
            .supportedFamilies([.accessoryRectangular, .accessoryInline])
    }
}

/// Knöpfe im Kontrollzentrum, auf dem Sperrbildschirm und für die Aktionstaste: öffnen die Schnelleingabe wie das Plus im Widget
func schnellKnopf(_ art: String, _ titel: String, _ bild: String) -> some ControlWidgetConfiguration {
    StaticControlConfiguration(kind: "de.trackapp.planer.schnell." + art) {
        ControlWidgetButton(action: SchnellOeffnen(art)) { Label(titel, systemImage: bild) }
    }
    .displayName(LocalizedStringResource(stringLiteral: titel))
    .description(LocalizedStringResource(stringLiteral: titel + " in Planer. eintragen"))
}

struct NotizKnopf: ControlWidget {
    var body: some ControlWidgetConfiguration { schnellKnopf("notiz", "Notiz", "square.and.pencil") }
}

struct TerminKnopf: ControlWidget {
    var body: some ControlWidgetConfiguration { schnellKnopf("termin", "Termin", "calendar.badge.plus") }
}

@main
struct PlanerWidgets: WidgetBundle {
    var body: some Widget {
        KombiWidget()
        KalenderWidget()
        NotizenWidget()
        TerminSperrWidget()
        NotizKnopf()
        TerminKnopf()
    }
}
