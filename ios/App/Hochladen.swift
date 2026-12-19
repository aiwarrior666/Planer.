import BackgroundTasks
import CryptoKit
import Foundation
import UIKit

/// Track. → Server (ab 3.5, v240 der Web-App; Plan in PLAN-SERVER.md): Die Web-App baut kleine Dokumente für Claude (track-heute und die Verläufe
/// track-gym, track-laeufe, track-koerper) und schickt sie als fertigen Text, sobald die App verlassen wird (Nachricht „server“ auf TrackHuelle.hochladen).
/// Hier werden sie abgelegt (Application Support/server) und mit dem Schlüssel aus dem Schlüsselbund hochgeladen: PUT /daten/<name>, der Text unverändert als Inhalt.
/// Ein Dokument, dessen Text seit dem letzten gelungenen Hochladen gleich geblieben ist, geht nicht noch einmal hinaus (Prüfsumme je Name).
/// Dazu die Hintergrund-Aktualisierung von iOS (BGAppRefreshTask, kommt nur, wann iOS will): Sie trägt Schlaf, HRV und Ruhepuls der letzten Tage in track-heute nach
/// (geht nur, wenn das iPhone entsperrt war: Health ist sonst verschlossen) und lädt hoch, was noch offen ist.
/// Zustand eines Durchgangs, den die Antworten des Servers von beliebigen Reihen aus ändern (nur unter der Sperre)
private final class Durchgang {
    let sperre = NSLock()
    var summen: [String: String] = [:], fehlerCode = 0, alleOk = true
    var aufschub = UIBackgroundTaskIdentifier.invalid
    var fertig = false
}

final class Hochladen {
    static let shared = Hochladen()
    static let aufgabe = "de.trackapp.planer.hochladen"
    private let reihe = DispatchQueue(label: "track.hochladen")
    private let summen = "server.summen"      // Name → Prüfsumme des zuletzt hochgeladenen Texts
    private let zuletzt = "server.zuletzt"    // Zeitpunkt des letzten gelungenen Hochladens (ms)
    private let status = "server.status"      // Status des letzten Versuchs (200, 401 …; 1 = Server nicht erreicht, 0 = noch keiner)
    private var laeuft = false, nochmal = false
    /// Meldet der Web-App das Ergebnis (TrackHuelle.hochgeladen)
    var melden: (() -> Void)?

    private var ordner: URL {
        let o = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent("server", isDirectory: true)
        try? FileManager.default.createDirectory(at: o, withIntermediateDirectories: true)
        return o
    }

    /// Nur Dokumente von Track.: „track-…“, aber nie „track-plan“ (den schreibt Claude) und nie fremde wie „lernuhr-heute“
    static func nameOk(_ n: String) -> Bool {
        n != "track-plan" && n.range(of: "^track-[a-z0-9-]{1,40}$", options: .regularExpression) != nil
    }

    private static func summe(_ text: String) -> String { SHA256.hash(data: Data(text.utf8)).map { String(format: "%02x", $0) }.joined() }

    /// Für info(): t letzter Erfolg in ms (0 = nie), s Status des letzten Versuchs
    var auskunft: [String: Any] { ["t": UserDefaults.standard.double(forKey: zuletzt), "s": UserDefaults.standard.integer(forKey: status)] }

    /// Dokumente aus der Web-App: ablegen und hochladen. Ein Text über 1 MB nimmt der Server nicht an, er bleibt weg.
    func annehmen(_ docs: [String: Any]) {
        reihe.async {
            for (name, wert) in docs {
                guard Hochladen.nameOk(name), let text = wert as? String, text.utf8.count < 1_000_000, text.hasPrefix("{") else { continue }
                let datei = self.ordner.appendingPathComponent(name + ".json")
                if (try? String(contentsOf: datei, encoding: .utf8)) != text { try? text.write(to: datei, atomically: true, encoding: .utf8) }
            }
            DispatchQueue.main.async { self.senden(nil) }
        }
    }

    /// Lädt alle abgelegten Dokumente hoch, die sich seit dem letzten gelungenen Hochladen geändert haben. Mit einem Aufschub von iOS, damit es auch nach dem Verlassen noch durchläuft.
    /// fertig(true), wenn nichts offen bleibt. Läuft schon ein Hochladen, kommt gleich danach ein zweites (es könnte ein neuer Text da sein).
    func senden(_ fertig: ((Bool) -> Void)?) {
        guard !laeuft else { nochmal = true; fertig?(false); return }
        guard let schluessel = Lernplan.shared.schluessel() else { fertig?(true); return }
        laeuft = true; nochmal = false
        let d = Durchgang()
        let aufschubEnde = { if d.aufschub != .invalid { UIApplication.shared.endBackgroundTask(d.aufschub); d.aufschub = .invalid } }
        d.aufschub = UIApplication.shared.beginBackgroundTask(withName: "hochladen") { aufschubEnde() }
        reihe.async {
            let alt = (UserDefaults.standard.dictionary(forKey: self.summen) as? [String: String]) ?? [:]
            let dateien = (try? FileManager.default.contentsOfDirectory(at: self.ordner, includingPropertiesForKeys: nil)) ?? []
            var offen: [(String, String, String)] = []   // Name, Text, Prüfsumme
            for datei in dateien where datei.pathExtension == "json" {
                let name = datei.deletingPathExtension().lastPathComponent
                guard Hochladen.nameOk(name), let text = try? String(contentsOf: datei, encoding: .utf8) else { continue }
                let s = Hochladen.summe(text)
                if alt[name] != s { offen.append((name, text, s)) }
            }
            let gruppe = DispatchGroup()
            d.summen = alt
            for (name, text, s) in offen {
                gruppe.enter()
                var r = URLRequest(url: Lernplan.basis.appendingPathComponent(name), cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 20)
                r.httpMethod = "PUT"
                r.setValue("Bearer " + schluessel, forHTTPHeaderField: "Authorization")
                r.setValue("application/json; charset=utf-8", forHTTPHeaderField: "Content-Type")
                r.httpBody = Data(text.utf8)
                URLSession.shared.dataTask(with: r) { _, antwort, _ in
                    let code = (antwort as? HTTPURLResponse)?.statusCode ?? 0
                    d.sperre.lock()
                    if code == 200 { d.summen[name] = s } else { d.alleOk = false; d.fehlerCode = code == 0 ? 1 : code }   // 1 = Server nicht erreicht
                    d.sperre.unlock()
                    gruppe.leave()
                }.resume()
            }
            gruppe.wait()
            d.sperre.lock(); let summen = d.summen, ok = d.alleOk, code = d.alleOk ? 200 : d.fehlerCode; d.sperre.unlock()
            if !offen.isEmpty {
                UserDefaults.standard.set(summen, forKey: self.summen)
                UserDefaults.standard.set(code, forKey: self.status)
                if ok { UserDefaults.standard.set(Date().timeIntervalSince1970 * 1000, forKey: self.zuletzt) }
            }
            let etwas = !offen.isEmpty
            DispatchQueue.main.async {
                self.laeuft = false
                if etwas { self.melden?() }
                aufschubEnde()
                if self.nochmal { self.senden(fertig) } else { fertig?(ok) }
            }
        }
    }

    /// Neuer Schlüssel (oder getrennt): Prüfsummen und Stand vergessen, damit beim nächsten Mal alles hinausgeht, auch auf einen neuen oder geleerten Server (Prüf-Agent 9.12.)
    func vergessen() {
        reihe.async { for k in [self.summen, self.zuletzt, self.status] { UserDefaults.standard.removeObject(forKey: k) } }
    }

    // MARK: Hintergrund-Aktualisierung von iOS

    /// Muss vor dem Ende des Starts angemeldet sein (AppDelegat). Die Kennung steht in Info/App.plist unter BGTaskSchedulerPermittedIdentifiers.
    func anmelden() {
        BGTaskScheduler.shared.register(forTaskWithIdentifier: Hochladen.aufgabe, using: nil) { aufgabe in
            guard let a = aufgabe as? BGAppRefreshTask else { return aufgabe.setTaskCompleted(success: false) }
            self.hintergrund(a)
        }
    }

    /// Beim Wechsel in den Hintergrund: frühestens in einer Stunde wieder (iOS entscheidet, wann wirklich)
    func planen() {
        let anfrage = BGAppRefreshTaskRequest(identifier: Hochladen.aufgabe)
        anfrage.earliestBeginDate = Date(timeIntervalSinceNow: 3600)
        try? BGTaskScheduler.shared.submit(anfrage)
    }

    private func hintergrund(_ aufgabe: BGAppRefreshTask) {
        planen()
        let d = Durchgang()
        let ende = { (ok: Bool) in DispatchQueue.main.async { if !d.fertig { d.fertig = true; aufgabe.setTaskCompleted(success: ok) } } }
        aufgabe.expirationHandler = { ende(false) }
        guard Lernplan.shared.schluessel() != nil else { return ende(true) }
        Gesundheit.shared.koerper(tage: 7) { liste in
            self.reihe.async {
                if let liste { self.koerperEinsetzen(liste) }
                DispatchQueue.main.async { self.senden(ende) }
            }
        }
    }

    /// Schlaf, HRV und Ruhepuls der letzten Tage in das abgelegte track-heute (koerper.tage wie in der Web-App: [Tag, Schlaf h, HRV ms, Ruhepuls], null ohne Wert),
    /// dazu koerper.aus_health mit der Uhrzeit. Nur wenn sich die Tage geändert haben; der Rest bleibt der Stand vom letzten Verlassen der App.
    private func koerperEinsetzen(_ liste: [[String: Any]]) {
        let datei = ordner.appendingPathComponent("track-heute.json")
        guard let daten = try? Data(contentsOf: datei), var heute = (try? JSONSerialization.jsonObject(with: daten)) as? [String: Any] else { return }
        var koerper = heute["koerper"] as? [String: Any] ?? [:]
        let tage: [[Any]] = liste.compactMap { t in
            guard let d = t["d"] as? String else { return nil }
            let h: Any = (t["sl"] as? Double).map { ($0 / 6).rounded() / 10 } ?? NSNull()
            return [d, h, (t["hv"] as? Double).map { $0.rounded() } ?? NSNull(), (t["rp"] as? Double).map { $0.rounded() } ?? NSNull()]
        }
        guard !tage.isEmpty else { return }
        let alt = (try? JSONSerialization.data(withJSONObject: koerper["tage"] ?? [])) ?? Data()
        guard let neu = try? JSONSerialization.data(withJSONObject: tage), neu != alt else { return }
        koerper["tage"] = tage
        let form = DateFormatter(); form.locale = Locale(identifier: "en_US_POSIX"); form.dateFormat = "yyyy-MM-dd HH:mm"
        koerper["aus_health"] = form.string(from: Date())
        heute["koerper"] = koerper
        guard let text = try? JSONSerialization.data(withJSONObject: heute, options: [.sortedKeys]), text.count < 1_000_000 else { return }
        try? text.write(to: datei, options: .atomic)
    }

    /// Selbsttest (Start mit -pruefen): Namen „ja|nein|nein|nein“ (track-heute, track-plan, lernuhr-heute, Großbuchstaben)
    static func pruefung() -> String {
        ["track-heute", "track-plan", "lernuhr-heute", "track-Heute"].map { nameOk($0) ? "ja" : "nein" }.joined(separator: "|")
    }
}
