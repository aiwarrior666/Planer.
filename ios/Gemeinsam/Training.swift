import ActivityKit
import AppIntents
import Foundation

/// Laufendes Gym-Training auf dem Sperrbildschirm (Live-Aktivität, ab 2.0). Die Web-App schickt nach jedem Abhaken { art: 'training', … } (hTr() in index.html);
/// die App startet, ändert oder beendet damit die Aktivität (TrainingLive), das Widget zeichnet sie (TrainingAktivitaet).
/// Geht mit jeder Installation, auch über AltStore: Live-Aktivitäten brauchen keine Freigabe von Apple.
struct TrainingAttribute: ActivityAttributes {
    struct ContentState: Codable, Hashable {
        var titel: String       // Name der Einheit, z. B. „Torso A“
        var ue: String          // Übung, die dran ist
        var satz: String        // „Satz 2 von 3“ (leer, wenn alles erledigt ist)
        var emp: String         // Empfehlung „85 kg × 8“ (leer ohne Empfehlung)
        var nr: String          // „Übung 3 von 6“
        var start: Date         // Beginn des Trainings (die Uhr läuft von selbst weiter)
        var pause: Date?        // letzter abgehakter Satz: Die Pause zählt von dort
    }
}

/// Knöpfe im Kontrollzentrum und auf dem Sperrbildschirm (ab 2.0, iOS 18): öffnen die Schnelleingabe wie die Knöpfe im Widget.
/// Die Aktion läuft in der App (openAppWhenRun). Sie merkt sich, was geöffnet werden soll, in der App-Gruppe; die App liest es, sobald sie vorn ist
/// (eine eigene Adresse wie planerpunkt:// lässt Apple aus dem Kontrollzentrum nicht zuverlässig öffnen).
struct SchnellOeffnen: AppIntent {
    static var title: LocalizedStringResource = "Schnelleingabe öffnen"
    static var description = IntentDescription("Öffnet in Track. nur das Eingabefeld für eine Notiz, eine Ausgabe oder einen Termin.")
    static var openAppWhenRun: Bool = true
    static var isDiscoverable: Bool = false

    @Parameter(title: "Was") var was: String

    init() { was = "notiz" }
    init(_ was: String) { self.was = was }

    @MainActor
    func perform() async throws -> some IntentResult {
        Ablage.oeffnenMerken(was)
        NotificationCenter.default.post(name: Ablage.oeffnenDa, object: nil)
        return .result()
    }
}
