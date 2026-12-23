import AppIntents
import Foundation

/// Kontrollzentrum: öffnet die App und darin nur das Eingabefeld. Liegt in beiden Zielen, weil die Aktion mit openAppWhenRun in der App läuft.
struct SchnellOeffnen: AppIntent {
    static var title: LocalizedStringResource = "Schnelleingabe öffnen"
    static var description = IntentDescription("Öffnet in Planer. nur das Eingabefeld für eine Notiz oder einen Termin.")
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
