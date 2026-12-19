import Foundation
import Security

/// Tagesplan der Lernuhr von seinem Server (ab 3.3, v238 der Web-App; sein Wort 9.12.2026: „Fortschritt soll sich selbst füllen … Daten vom Server“).
/// Die Lernuhr legt ihren Plan von heute als Dokument „lernuhr-heute“ auf den Server; die App holt es beim Start und bei jedem Zurückkommen
/// über `/daten/lernuhr-heute` mit dem Schlüssel des Servers und gibt es an die Web-App (`TrackHuelle.lernplan`).
/// Den Schlüssel trägt er einmal in den Einstellungen von Track. ein; er liegt nur im Schlüsselbund dieser App, nie in der Web-App, der Sicherung oder dem Repo.
final class Lernplan {
    static let shared = Lernplan()
    private let dienst = "de.trackapp.planer.server"
    /// Ab 3.5 holt dieselbe Abfrage auch „track-plan“ (Plan von Claude, TrackHuelle.plan); Hochladen.swift lädt mit demselben Schlüssel hoch
    static let basis = URL(string: "https://server.ab-daten.workers.dev/daten/")!
    private var laeuft: Set<String> = []
    private var runde = 0     // zählt jede Änderung des Schlüssels: eine Antwort von vorher wird verworfen und neu geholt

    private var frage: [String: Any] { [kSecClass as String: kSecClassGenericPassword, kSecAttrService as String: dienst, kSecAttrAccount as String: "schluessel"] }

    func schluessel() -> String? {
        var q = frage; q[kSecReturnData as String] = true; q[kSecMatchLimit as String] = kSecMatchLimitOne
        var wert: AnyObject?
        guard SecItemCopyMatching(q as CFDictionary, &wert) == errSecSuccess, let d = wert as? Data, let s = String(data: d, encoding: .utf8), !s.isEmpty else { return nil }
        return s
    }

    /// Neuer Schlüssel aus den Einstellungen; leer heißt trennen
    func setzen(_ s: String) {
        runde += 1
        SecItemDelete(frage as CFDictionary)
        let rein = s.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !rein.isEmpty, let d = rein.data(using: .utf8) else { return }
        var q = frage; q[kSecValueData as String] = d; q[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlock
        SecItemAdd(q as CFDictionary, nil)
    }

    /// Antwort für die Web-App: verbunden (Schlüssel da), status (200, 401, 404 …; 0 = Server nicht erreicht), doc (wie der Server es liefert)
    func holen(_ name: String = "lernuhr-heute", _ dann: @escaping ([String: Any]) -> Void) {
        guard let s = schluessel() else { return dann(["verbunden": false]) }
        guard !laeuft.contains(name) else { return }
        laeuft.insert(name)
        let meine = runde
        var r = URLRequest(url: Lernplan.basis.appendingPathComponent(name), cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 15)
        r.setValue("Bearer " + s, forHTTPHeaderField: "Authorization")
        URLSession.shared.dataTask(with: r) { daten, antwort, _ in
            let code = (antwort as? HTTPURLResponse)?.statusCode ?? 0
            var aus: [String: Any] = ["verbunden": true, "status": code]
            if code == 200, let daten, let o = try? JSONSerialization.jsonObject(with: daten) as? [String: Any] { aus["doc"] = o }
            DispatchQueue.main.async {
                self.laeuft.remove(name)
                if meine != self.runde { return self.holen(name, dann) }   // während der Abfrage verbunden oder getrennt
                dann(aus)
            }
        }.resume()
    }
}
