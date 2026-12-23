import AppIntents
import Foundation
import WidgetKit

// Aktionen für die App „Kurzbefehle“, Siri und ein Symbol auf dem Home-Bildschirm. Sie laufen, ohne dass Planer. aufgeht:
// Was eingetragen wird, merkt die Ablage vor, und die Web-App übernimmt es beim nächsten Öffnen. Das Widget zeigt eine neue Notiz sofort.

/// Sagt der offenen App Bescheid, damit sie Vorgemerktes gleich übernimmt
private func eingangMelden() { NotificationCenter.default.post(name: Halter.eingangDa, object: nil) }

struct NotizHinzufuegen: AppIntent {
    static var title: LocalizedStringResource = "Notiz hinzufügen"
    static var description = IntentDescription("Legt eine Notiz in Planer. an, ohne die App zu öffnen.")
    static var openAppWhenRun: Bool = false

    @Parameter(title: "Text", requestValueDialog: "Was möchtest du notieren?")
    var text: String

    func perform() async throws -> some IntentResult & ProvidesDialog {
        let sauber = text.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !sauber.isEmpty else { return .result(dialog: "Die Notiz war leer.") }
        Ablage.notizDazu(sauber)
        // Die Notiz steht schon im Stand für das Widget: gleich neu zeichnen, auch wenn die App nicht offen ist
        WidgetCenter.shared.reloadAllTimelines()
        eingangMelden()
        return .result(dialog: "Notiert.")
    }
}

/// Termin per Siri oder Kurzbefehl (ab 2.0): ein Satz wie in der Schnelleingabe („Zahnarzt morgen 15 Uhr“, gelesen von TerminLesen wie in der App),
/// direkt in Apples Kalender, in den Kalender und mit der Erinnerung, die die App vorbelegt. Ohne Tag heute, ohne Uhrzeit ganztägig.
struct TerminEintragen: AppIntent {
    static var title: LocalizedStringResource = "Termin eintragen"
    static var description = IntentDescription("Trägt einen Termin in deinen Kalender ein, ohne die App zu öffnen, z. B. „Zahnarzt morgen 15 Uhr“.")
    static var openAppWhenRun: Bool = false

    @Parameter(title: "Termin", requestValueDialog: "Was und wann?")
    var satz: String

    func perform() async throws -> some IntentResult & ProvidesDialog {
        let e = TerminLesen.lesen(satz, Date())
        guard !e.t.isEmpty else { return .result(dialog: "Ich habe keinen Titel erkannt.") }
        guard Termine.shared.zustand == "an" else { return .result(dialog: "Planer. darf den Kalender noch nicht benutzen. Öffne die App und erlaube ihn.") }
        let z = TerminLesen.zeiten(e, Date()), stand = Ablage.lesen()
        var auftrag: [String: Any] = ["t": e.t, "s": (z.s.timeIntervalSince1970 * 1000).rounded(), "e": (z.e.timeIntervalSince1970 * 1000).rounded(), "g": z.g ? 1 : 0]
        // Erinnerung wie in der App gewählt; ohne Stand vom Kalender 60 Minuten vor einem Termin mit Uhrzeit (wie die Schnelleingabe)
        let minuten: Double? = stand?.kals != nil ? (z.g ? stand?.erG : stand?.erZ) : (z.g ? nil : 60)
        auftrag["er"] = minuten.map { $0 as Any } ?? NSNull()
        if let kal = stand?.kal, !kal.isEmpty { auftrag["kal"] = kal }
        let fehler: String = await withCheckedContinuation { weiter in Termine.shared.speichern(auftrag) { weiter.resume(returning: $0) } }
        guard fehler.isEmpty else { return .result(dialog: "Nicht gespeichert: \(fehler)") }
        Termine.shared.widgetNeu()
        let wann = DateFormatter()
        wann.locale = Locale(identifier: "de_DE")
        wann.dateFormat = z.g ? "EEEE, d. MMMM" : "EEEE, d. MMMM, HH:mm 'Uhr'"
        return .result(dialog: "„\(e.t)“ am \(wann.string(from: z.s)) eingetragen.")
    }
}

/// Damit „Notiz“ und „Termin“ ohne Einrichten in Kurzbefehle, in der Suche und bei Siri stehen
struct PlanerKurzbefehle: AppShortcutsProvider {
    static var appShortcuts: [AppShortcut] {
        AppShortcut(intent: NotizHinzufuegen(), phrases: ["Notiz in \(.applicationName)", "Neue Notiz in \(.applicationName)"], shortTitle: "Notiz", systemImageName: "note.text")
        AppShortcut(intent: TerminEintragen(), phrases: ["Termin in \(.applicationName)", "Neuer Termin in \(.applicationName)"], shortTitle: "Termin", systemImageName: "calendar.badge.plus")
    }
}
