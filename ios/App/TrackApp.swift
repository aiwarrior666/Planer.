import SwiftUI
import UIKit
import WebKit
import WidgetKit

// Die App ist die Web-App, gezeigt in einem Fenster ohne Browser-Leisten.
// Sie liegt unter einer eigenen, festen Adresse (planerapp://lokal/). An dieser Adresse hängt der Speicher
// der Web-App (localStorage): Sie darf sich deshalb nie mehr ändern, sonst wären die Daten des Nutzers weg.
@main
struct TrackApp: App {
    @StateObject private var lage = Lage.shared
    @Environment(\.scenePhase) private var phase
    /// Start der App und Mitteilungen (ab 2.0): Health-Beobachter, Knöpfe „Zone 2“ und „Intervall/Schwelle“ nach einem Lauf
    @UIApplicationDelegateAdaptor(AppDelegat.self) private var delegat

    var body: some Scene {
        WindowGroup {
            if CommandLine.arguments.contains("-widgetbild") {
                WidgetVorschau()
            } else if CommandLine.arguments.contains("-tagbild") {
                TagVorschau()
            } else if CommandLine.arguments.contains("-sperrbild") {
                SperrVorschau()
            } else {
                ZStack {
                    WebView()
                        .ignoresSafeArea()
                        .background(Color("Startfarbe"))   // wie das Startbild und der Grund der Seite (seit v161 Nachtblau)
                    if let art = lage.schnell { Schnelleingabe(art: art) }
                }
                // Eigene Adresse der App: planerpunkt://schnell/notiz (oder ausgabe) zeigt nur die Schnelleingabe, z. B. aus dem Widget;
                // planerpunkt://neu/ausgabe öffnet das Blatt in der App, planerpunkt://lauf?… trägt einen Lauf ein (für Kurzbefehle).
                .onOpenURL { adresse in
                    if adresse.host == "schnell", let art = Schnell(rawValue: adresse.lastPathComponent) {
                        Schnell.freiraeumen()
                        lage.schnell = art
                    } else {
                        Halter.wartend = adresse
                        NotificationCenter.default.post(name: Halter.eingang, object: nil)
                    }
                }
                // Sobald die App im Hintergrund ist, ist die Schnelleingabe vorbei: Beim nächsten Öffnen steht wieder die App da
                .onChange(of: phase) { _, neu in
                    if neu == .background { lage.schnell = nil }
                    if neu == .active { oeffnen() }
                }
                // Knopf im Kontrollzentrum (ab 2.0): Die Aktion läuft in der App und merkt sich, was geöffnet werden soll
                .onReceive(NotificationCenter.default.publisher(for: Ablage.oeffnenDa)) { _ in oeffnen() }
            }
        }
    }
}

extension TrackApp {
    /// Schnelleingabe aus dem Kontrollzentrum: notiz, ausgabe, termin
    private func oeffnen() {
        guard let was = Ablage.oeffnenHolen(), let art = Schnell(rawValue: was) else { return }
        Schnell.freiraeumen()
        lage.schnell = art
    }
}

/// Spürbare Rückmeldung (ab 0.8). Die Web-App sagt nur, was passiert ist; welcher Impuls dazu passt, steht hier.
/// Die Geber bleiben bestehen und werden nach jedem Impuls wieder bereit gemacht, sonst käme der nächste spürbar verspätet.
@MainActor
enum Haptik {
    private static let wahl = UISelectionFeedbackGenerator()
    private static let leicht = UIImpactFeedbackGenerator(style: .light)
    private static let mittel = UIImpactFeedbackGenerator(style: .medium)
    private static let meldung = UINotificationFeedbackGenerator()

    static func gib(_ was: String) {
        switch was {
        case "wahl": wahl.selectionChanged(); wahl.prepare()          // Umschalter, Bereich, Klappzeile, Punkt im Graphen
        case "leicht": leicht.impactOccurred(); leicht.prepare()      // abhaken
        case "mittel": mittel.impactOccurred(); mittel.prepare()      // löschen, Training starten
        case "erfolg": meldung.notificationOccurred(.success)         // gespeichert
        case "fehler": meldung.notificationOccurred(.error)           // Eingabe fehlt oder passt nicht
        default: break
        }
    }
}

enum Web {
    static let scheme = "planerapp"
    static let start = URL(string: "planerapp://lokal/index.html")!
    /// Hier liegt immer die neueste Web-App (GitHub Pages, Zweig main)
    /// Seit 1.8 (29.11.2026): Das Repository zog zu aiwarrior666/Track., die alte Adresse gibt 404. Der Speicher hängt nicht hieran, sondern an trackapp://lokal.
    static let quelle = URL(string: "https://aiwarrior666.github.io/Planer./index.html")!
    /// Versionsnummer der Seite, die zuletzt an das Fenster ausgeliefert wurde, also der gezeigten (siehe Lokal)
    static var gezeigt = 0

    /// Mit der App ausgelieferte Fassung
    static var mitgeliefert: URL? { Bundle.main.resourceURL?.appendingPathComponent("web", isDirectory: true) }

    /// Zuletzt aus dem Netz geholte Fassung
    static var geladen: URL {
        let ordner = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent("web", isDirectory: true)
        try? FileManager.default.createDirectory(at: ordner, withIntermediateDirectories: true)
        return ordner.appendingPathComponent("index.html")
    }

    /// Versionsnummer aus der Fußzeile der Web-App: class="ver">v59<
    static func version(_ daten: Data?) -> Int {
        guard let daten = daten, let text = String(data: daten, encoding: .utf8),
              let treffer = text.range(of: #"class="ver">v[0-9]+<"#, options: .regularExpression) else { return 0 }
        return Int(text[treffer].filter { $0.isNumber }) ?? 0
    }

    /// Die neuere von beiden Fassungen. So gewinnt nach einem App-Update nie eine ältere, früher nachgeladene Seite.
    static func seite() -> Data? {
        let mit = mitgeliefert.flatMap { try? Data(contentsOf: $0.appendingPathComponent("index.html")) }
        let neu = try? Data(contentsOf: geladen)
        return version(neu) > version(mit) ? neu : mit
    }
}

/// Liefert die Dateien der Web-App unter planerapp://lokal/ aus
final class Lokal: NSObject, WKURLSchemeHandler {
    private let typen = ["html": "text/html; charset=utf-8", "png": "image/png", "webmanifest": "application/manifest+json"]

    func webView(_ webView: WKWebView, start aufgabe: WKURLSchemeTask) {
        guard let url = aufgabe.request.url else { return aufgabe.didFailWithError(URLError(.badURL)) }
        var name = url.path.trimmingCharacters(in: CharacterSet(charactersIn: "/"))
        if name.isEmpty { name = "index.html" }
        var daten: Data?
        if name == "index.html" {
            daten = Web.seite()
            Web.gezeigt = Web.version(daten)
        } else if !name.contains(".."), let ordner = Web.mitgeliefert {
            daten = try? Data(contentsOf: ordner.appendingPathComponent(name))
        }
        let kopf = ["Content-Type": typen[url.pathExtension] ?? "application/octet-stream", "Cache-Control": "no-store"]
        let antwort = HTTPURLResponse(url: url, statusCode: daten == nil ? 404 : 200, httpVersion: "HTTP/1.1", headerFields: kopf)!
        aufgabe.didReceive(antwort)
        aufgabe.didReceive(daten ?? Data())
        aufgabe.didFinish()
    }

    func webView(_ webView: WKWebView, stop aufgabe: WKURLSchemeTask) {}
}

struct WebView: UIViewRepresentable {
    func makeCoordinator() -> Halter { Halter() }

    func makeUIView(context: Context) -> WKWebView {
        let einstellung = WKWebViewConfiguration()
        einstellung.setURLSchemeHandler(Lokal(), forURLScheme: Web.scheme)
        // Verbindung zur Web-App: Sie schickt über window.webkit.messageHandlers.track, die Hülle antwortet über window.TrackHuelle
        einstellung.userContentController.add(context.coordinator, name: "track")
        let view = WKWebView(frame: .zero, configuration: einstellung)
        view.isOpaque = false
        view.backgroundColor = .clear
        // Die Web-App rechnet die Ränder um Kamera und Home-Balken selbst ein (safe-area-inset)
        view.scrollView.contentInsetAdjustmentBehavior = .never
        view.scrollView.bounces = false
        view.allowsBackForwardNavigationGestures = false
        view.navigationDelegate = context.coordinator
        if CommandLine.arguments.contains("-pruefen") { Halter.probeEingang(); Laufbuch.probe(); Gymbuch.probe() }
        view.load(URLRequest(url: Web.start))
        context.coordinator.view = view
        context.coordinator.aktualisieren()
        NotificationCenter.default.addObserver(context.coordinator, selector: #selector(Halter.aktualisieren), name: UIApplication.willEnterForegroundNotification, object: nil)
        NotificationCenter.default.addObserver(context.coordinator, selector: #selector(Halter.zurueck), name: UIApplication.willEnterForegroundNotification, object: nil)
        NotificationCenter.default.addObserver(context.coordinator, selector: #selector(Halter.adresse), name: Halter.eingang, object: nil)
        NotificationCenter.default.addObserver(context.coordinator, selector: #selector(Halter.eingangHolen), name: Halter.eingangDa, object: nil)
        NotificationCenter.default.addObserver(context.coordinator, selector: #selector(Halter.uhrMelden), name: Halter.eingangDa, object: nil)
        NotificationCenter.default.addObserver(context.coordinator, selector: #selector(Halter.verlassen), name: UIApplication.willResignActiveNotification, object: nil)
        // Ab 2.5: Eine nachgeladene Web-App wird gezeigt, sobald die App im Hintergrund ist (siehe zeigen)
        NotificationCenter.default.addObserver(context.coordinator, selector: #selector(Halter.zeigen), name: UIApplication.didEnterBackgroundNotification, object: nil)
        // Sicherung von selbst: Das Ergebnis jedes Schreibversuchs geht an die Web-App zurück
        let halter = context.coordinator
        Sicherung.shared.melden = { [weak halter] in halter?.gesichert() }
        // Kalender (ab 1.3): Ändert sich dort etwas, auch von außen, geht die Liste der Termine neu an die Web-App
        Termine.shared.melden = { [weak halter] in halter?.termineSenden() }
        // Server (ab 3.5): Ergebnis des Hochladens an die Web-App (Einstellungen → Heute → Server)
        Hochladen.shared.melden = { [weak halter] in halter?.hochgeladen() }
        return view
    }

    func updateUIView(_ uiView: WKWebView, context: Context) {}
}

final class Halter: NSObject, WKNavigationDelegate, WKScriptMessageHandler {
    static let eingang = Notification.Name("track.adresse")
    /// Ein Kurzbefehl hat etwas vorgemerkt, während die App läuft
    static let eingangDa = Notification.Name("track.eingang")
    /// Die Web-App hat einen neuen Stand geschickt, und er liegt in der App-Gruppe (für die Schnelleingabe, die daraus die Konten liest)
    static let standNeu = Notification.Name("track.stand")
    /// Adresse, mit der die App geöffnet wurde; wartet, bis die Web-App geladen ist
    static var wartend: URL?

    weak var view: WKWebView?
    private var zuletzt = Date.distantPast
    private var bereit = false        // die Web-App hat sich gemeldet
    private var standDa = false       // sie hat einen Stand geschickt
    private var geplant = ""          // wofür die Mitteilungen zuletzt geplant wurden
    private var wartet = 0            // Version einer nachgeladenen Web-App, die wegen eines offenen Blatts noch nicht gezeigt wird
    private var aufschub = UIBackgroundTaskIdentifier.invalid   // Aufschub von iOS beim Verlassen der App, solange die Sicherung geschrieben wird
    /// Im Selbsttest und für das Bild aus dem Simulator keine Abfrage von iOS („Mitteilungen erlauben?“)
    private let still = CommandLine.arguments.contains("-pruefen") || CommandLine.arguments.contains("-ohneFragen")

    /// Ruft eine Funktion der Web-App auf (window.TrackHuelle), mit den Werten als ihren Angaben. Kennt die Web-App die Funktion nicht, passiert nichts.
    private func rufe(_ name: String, _ werte: Any...) {
        guard JSONSerialization.isValidJSONObject(werte), let daten = try? JSONSerialization.data(withJSONObject: werte), let json = String(data: daten, encoding: .utf8) else { return }
        view?.evaluateJavaScript("window.TrackHuelle && window.TrackHuelle.\(name) && window.TrackHuelle.\(name).apply(null, \(json)) && 0", completionHandler: nil)
    }

    func userContentController(_ userContentController: WKUserContentController, didReceive nachricht: WKScriptMessage) {
        guard let inhalt = nachricht.body as? [String: Any], let art = inhalt["art"] as? String else { return }
        if art == "bereit" {
            bereit = true
            auskunft(); eingangHolen(); healthHolen(); adresse(); termineSenden(); lernplanHolen()
            Sicherung.shared.nachholen()
            // Health (ab 2.0): nach der neuen Installation fragt iOS einmal von selbst, danach kommt alles ohne Zutun
            if !still { Gesundheit.shared.vonSelbst { self.auskunft(); self.healthHolen() } }
        } else if art == "stand" {
            stand(inhalt)
        } else if art == "health" {
            Gesundheit.shared.verbinden { self.auskunft(); self.healthHolen() }
        } else if art == "laufDetails" {
            // Details zu Läufen (ab 2.8): Die Web-App nennt die Kennungen, die Antwort kommt immer, auch leer (dann weiß sie, dass Health nichts dazu hat)
            Gesundheit.shared.laufDetails(inhalt["ids"] as? [String] ?? []) { self.rufe("laufDetails", $0) }
        } else if art == "karte" || art == "karteVoll" {
            // Karte eines Laufs (ab 4.2): die Strecke schickt die Web-App mit (rt), sonst holt die App sie über die Kennung (id) aus Health.
            // karte: Bild für die Seite, die Antwort kommt immer (bild fehlt, wenn es keins gibt); karteVoll: Vollbild zum Zoomen
            let nr = inhalt["nr"] as? Int ?? 0, id = inhalt["id"] as? String ?? "", stil = inhalt["stil"] as? String ?? ""
            let weiter: ([[Double]]?) -> Void = { rt in
                DispatchQueue.main.async {
                    if art == "karteVoll" { Karte.zeigen(rt ?? [], titel: inhalt["titel"] as? String ?? "", stil: stil, von: self.view?.window?.rootViewController); return }
                    Karte.bild(rt ?? [], breite: (inhalt["w"] as? NSNumber)?.doubleValue ?? 0, hoehe: (inhalt["h"] as? NSNumber)?.doubleValue ?? 0, dunkel: inhalt["dunkel"] as? Bool ?? true, stil: stil) { bild, xy in
                        DispatchQueue.main.async { var o: [String: Any] = ["nr": nr, "id": id, "key": inhalt["key"] as? String ?? ""]; if let bild = bild { o["bild"] = bild; o["xy"] = xy }; self.rufe("karte", o) }
                    }
                }
            }
            if let rt = inhalt["rt"] as? [[Double]], rt.count >= 2 { weiter(rt) } else { Gesundheit.shared.streckeFuer(id, weiter) }
        } else if art == "nacht" {
            // Kurven einer Nacht (ab 3.8): Die Web-App nennt Tag, Beginn und Ende des Hauptschlafs; die Antwort kommt immer, auch leer
            let tag = inhalt["tag"] as? String ?? ""
            Gesundheit.shared.nachtKurve(von: (inhalt["a"] as? NSNumber)?.doubleValue ?? 0, bis: (inhalt["b"] as? NSNumber)?.doubleValue ?? 0) { werte in
                var o = werte; o["tag"] = tag; self.rufe("nacht", o)
            }
        } else if art == "sicherung" {
            Sicherung.shared.annehmen(inhalt)
        } else if art == "ordner" {
            ordnerWaehlen()
        } else if art == "ordnerWeg" {
            Sicherung.shared.ordnerVergessen()
        } else if art == "haptik" {
            Haptik.gib(inhalt["w"] as? String ?? "")
        } else if art == "termine" {
            termineSenden()
        } else if art == "server" {
            // Dokumente für Claude (ab 3.5, Antwort auf hochladen beim Verlassen): ablegen und hochladen, was sich geändert hat
            Hochladen.shared.annehmen(inhalt["docs"] as? [String: Any] ?? [:])
        } else if art == "serverSchluessel" {
            // Schlüssel des Servers aus den Einstellungen (ab 3.3): in den Schlüsselbund, dann gleich holen; leer heißt trennen
            Lernplan.shared.setzen(inhalt["s"] as? String ?? "")
            Hochladen.shared.vergessen()
            lernplanHolen()
        } else if art == "terminAn" {
            // Der Nutzer hat in der Web-App „Termin“ angetippt oder den Kalender eingeschaltet: Jetzt fragt iOS (nur beim ersten Mal)
            Termine.shared.fragen { self.auskunft(); self.termineSenden() }
        } else if art == "termin" {
            Termine.shared.speichern(inhalt) { fehler in self.terminFertig(fehler) }
        } else if art == "terminWeg" {
            Termine.shared.loeschen(inhalt) { fehler in self.terminFertig(fehler) }
        } else if art == "training" {
            // Laufendes Training auf dem Sperrbildschirm (ab 2.0)
            // Im Selbsttest nicht: Dort startet die Probe eine Aktivität, und die leere Web-App würde sie gleich wieder beenden
            if !CommandLine.arguments.contains("-pruefen") { TrainingLive.melden(inhalt) }
        } else if art == "pause" {
            // Pausen-Timer (ab 3.6): Mitteilung „Pause vorbei“ planen oder streichen (sek 0); im Selbsttest keine Frage nach Mitteilungen
            if !still { Mitteilungen.pause(sek: (inhalt["sek"] as? NSNumber)?.doubleValue ?? 0, text: inhalt["text"] as? String ?? "") }
        } else if art == "einstellungen" {
            // Seite von Track. in den Einstellungen des iPhones: Dort lässt sich ein abgelehnter Zugriff auf den Kalender erlauben
            if let url = URL(string: UIApplication.openSettingsURLString) { UIApplication.shared.open(url) }
        }
    }

    /// Sagt der Web-App, welche Fassung der Hülle läuft, bis wann sie gültig ist, ob Health freigegeben ist und wie es um die Sicherung von selbst steht.
    /// An „sicherung“ erkennt die Web-App, dass sie ihre Sicherung schicken darf (ab 0.5).
    private func auskunft() {
        var info: [String: Any] = ["app": Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String ?? "", "health": Gesundheit.shared.zustand,
                                   "live": true, "altstore": Profil.ueberAltStore, "hintergrund": Gesundheit.shared.hintergrund, "details": Gesundheit.shared.details, "route": Gesundheit.shared.route,
                                   "sicherung": Sicherung.shared.auskunft, "uhr": Laufbuch.auskunft, "gym": Gymbuch.auskunft,
                                   "kalender": Termine.shared.zustand, "server": Hochladen.shared.auskunft]
        if let ablauf = Profil.ablauf { info["ablauf"] = ablauf.timeIntervalSince1970 * 1000 }
        rufe("info", info)
    }

    /// Nach „Lauf merken“ oder „Lauf eintragen“ (Kurzbefehle, siehe Uhr.swift; ebenso „Gym merken“ und „Gym eintragen“ aus Gym.swift) bei offener App:
    /// der Web-App sagen, was die Uhr gemeldet hat
    @objc func uhrMelden() {
        DispatchQueue.main.async { if self.bereit { self.auskunft() } }
    }

    /// Stand der Sicherung an die Web-App: nach jedem Schreibversuch (erst „Dokumente“, dann getrennt der gewählte Ordner)
    /// und wenn ein Ordner gewählt oder abgewählt wurde
    func gesichert() {
        guard bereit else { return }
        rufe("gesichert", Sicherung.shared.auskunft)
    }

    /// Die App wird verlassen: Die Web-App schickt jetzt ihre Sicherung, falls seit der letzten etwas geändert wurde.
    /// Dazu ein Aufschub von iOS, damit die Datei noch geschrieben wird, auch wenn die App gleich im Hintergrund ist:
    /// mindestens vier Sekunden (so lange hat die Web-App Zeit zu schicken) und solange noch geschrieben wird, höchstens rund 24 Sekunden.
    @objc func verlassen() {
        guard bereit else { return }
        if aufschub == .invalid {
            aufschub = UIApplication.shared.beginBackgroundTask(withName: "sicherung") { [weak self] in self?.aufschubEnde() }
            aufschubWarten(5)
        }
        rufe("sichern")
        rufe("hochladen")   // ab 3.5: die Dokumente für Claude (Nachricht „server“ zurück)
    }

    /// Ergebnis des Hochladens an die Web-App (ab 3.5)
    func hochgeladen() {
        guard bereit else { return }
        rufe("hochgeladen", Hochladen.shared.auskunft)
    }

    /// Sieht nach vier Sekunden nach, ob noch geschrieben wird (etwa in einen Ordner in iCloud); rest: wie oft danach noch gewartet wird
    private func aufschubWarten(_ rest: Int) {
        DispatchQueue.main.asyncAfter(deadline: .now() + 4) {
            if rest > 0 && Sicherung.shared.schreibt { self.aufschubWarten(rest - 1) } else { self.aufschubEnde() }
        }
    }

    private func aufschubEnde() {
        guard aufschub != .invalid else { return }
        UIApplication.shared.endBackgroundTask(aufschub)
        aufschub = .invalid
    }

    /// Termine aus dem Kalender an die Web-App (ab 1.3): beim Start, beim Zurückkommen, nach jeder Änderung dort und wenn die Web-App darum bittet.
    /// Ohne Zugriff geht nur der Zustand hinüber.
    func termineSenden() {
        guard bereit else { return }
        Termine.shared.lesen { antwort in self.rufe("termine", antwort) }
    }

    /// Nach dem Speichern oder Löschen eines Termins: einen Fehler im Wortlaut melden, dann die Liste, wie sie jetzt im Kalender steht
    private func terminFertig(_ fehler: String) {
        if !fehler.isEmpty { rufe("terminFehler", fehler) }
        termineSenden()
    }

    /// Aus Health (ab 2.0): Läufe und Gym-Einheiten der letzten 30 Tage, Gewichte aus anderen Apps der letzten 90 Tage. Die Web-App nimmt jede Kennung nur einmal.
    private func healthHolen() {
        Gesundheit.shared.trainingsHolen { laeufe, gym in
            if !laeufe.isEmpty { self.rufe("laeufe", laeufe) }
            if !gym.isEmpty { self.rufe("gyms", gym) }
        }
        Gesundheit.shared.gewichte { liste in if !liste.isEmpty { self.rufe("gewichte", liste) } }
        Gesundheit.shared.form { werte in if !werte.isEmpty { self.rufe("form", werte) } }
    }

    @objc func zurueck() {
        guard bereit else { return }
        zeigen()
        auskunft(); eingangHolen(); healthHolen(); termineSenden(); lernplanHolen()
        Sicherung.shared.nachholen()
    }

    /// Plan der Lernuhr vom Server an die Web-App (ab 3.3); ab 3.5 dazu der Plan von Claude („track-plan“, TrackHuelle.plan)
    func lernplanHolen() {
        guard bereit else { return }
        Lernplan.shared.holen { self.rufe("lernplan", $0) }
        Lernplan.shared.holen("track-plan") { self.rufe("plan", $0) }
    }

    /// Zeigt eine nachgeladene Web-App, die neuer ist als die gezeigte, aber nie, solange ein Blatt offen ist:
    /// Dann bleibt sie vorgemerkt und kommt beim nächsten Zurückkommen in die App. Je nachgeladener Fassung wird höchstens einmal neu geladen.
    /// Vor dem Neuladen schickt die Web-App noch ihre Sicherung, falls etwas offen ist: Was sie sich dazu gemerkt hat, ginge mit der Seite verloren.
    /// Ab 2.5 nie mehr mitten im Benutzen (bis 2.4 rund eine Sekunde nach dem Öffnen: Die Seite flackerte, und ein behobener Fehler war beim ersten Öffnen noch zu sehen),
    /// sondern sobald die App im Hintergrund ist; war da ein Blatt offen, beim Zurückkommen.
    @objc func zeigen() {
        guard wartet > Web.gezeigt else { return }
        view?.evaluateJavaScript("document.querySelector('dialog[open]') ? 0 : (window.TrackHuelle && window.TrackHuelle.sichern && window.TrackHuelle.sichern(), 1)") { ergebnis, _ in
            if (ergebnis as? Int) == 1 {
                self.wartet = 0
                self.view?.reload()
            }
        }
    }

    /// Übergibt der Web-App, was im Widget oder per Kurzbefehl vorgemerkt wurde. Gestrichen wird nur, was sie als übernommen zurückmeldet.
    @objc func eingangHolen() {
        DispatchQueue.main.async {
            let liste = Ablage.eingang()
            guard self.bereit, !liste.isEmpty, JSONSerialization.isValidJSONObject(liste), let daten = try? JSONSerialization.data(withJSONObject: liste),
                  let json = String(data: daten, encoding: .utf8) else { return }
            self.view?.evaluateJavaScript("JSON.stringify(window.TrackHuelle.eingang(\(json)))") { ergebnis, _ in
                guard let text = ergebnis as? String, let ids = (try? JSONSerialization.jsonObject(with: Data(text.utf8))) as? [String] else { return }
                Ablage.erledigt(ids)
            }
        }
    }

    /// Neuer Stand der Web-App: Mitteilungen planen (nur wenn sich etwas daran geändert hat) und für das Widget ablegen
    private func stand(_ inhalt: [String: Any]) {
        standDa = true
        let sicherung = inhalt["sicherung"] as? String ?? ""
        let schluessel = sicherung + "|" + String(Profil.ablauf?.timeIntervalSince1970 ?? 0)
        if schluessel != geplant && !still {
            geplant = schluessel
            Mitteilungen.planen(sicherung: sicherung, ablauf: Profil.ablauf)
        }
        // Konten und das vorbelegte Konto für die Schnelleingabe. Nur Einträge mit Kennung und Name: Ein unvollständiger machte sonst den ganzen Stand unlesbar.
        let konten: [[String: String]] = (inhalt["konten"] as? [[String: Any]] ?? []).compactMap { eins in
            guard let id = eins["id"] as? String, let n = eins["n"] as? String else { return nil }
            return ["id": id, "n": n]
        }
        // Kategorien und Händler für die Frage beim Bezahlen (ab 0.9). Bis 1.1 fehlten sie hier: Die Frage kam deshalb nie (gefunden am 25.11.).
        let kats: [[String: String]] = (inhalt["kats"] as? [[String: Any]] ?? []).compactMap { eins in
            guard let id = eins["id"] as? String, let n = eins["n"] as? String else { return nil }
            return ["id": id, "n": n]
        }
        let haendler: [String] = (inhalt["haendler"] as? [Any] ?? []).compactMap { $0 as? String }
        // Zahlen für das Widget „Überblick“ (ab 1.2): nur vollständige Einträge, höchstens vier
        let zahlen: [[String: String]] = (inhalt["zahlen"] as? [[String: Any]] ?? []).compactMap { eins in
            guard let b = eins["b"] as? String, let t = eins["t"] as? String, let w = eins["w"] as? String, let s = eins["s"] as? String else { return nil }
            return ["b": b, "t": t, "w": w, "s": s]
        }
        // Wörter für Händler, die die Web-App selbst einsortiert (ab 1.4): Bei ihnen fragt „Ausgabe eintragen“ nicht nach
        let muster: [String] = (inhalt["muster"] as? [Any] ?? []).compactMap { $0 as? String }
        var widget: [String: Any] = ["tage": inhalt["tage"] ?? [], "notizen": inhalt["notizen"] ?? [], "nz": inhalt["nz"] ?? [],
                                     "konten": konten, "konto": inhalt["konto"] as? String ?? "",
                                     "kats": kats, "haendler": haendler, "zahlen": Array(zahlen.prefix(4)), "muster": muster]
        // Für die Schnelleingabe „Termin“ (ab 1.6, v147): Kalender zur Wahl (nur mit Kennung und Name, Farbe nur als #RRGGBB), der vorbelegte, die Erinnerungen.
        // Fehlen sie (ältere Web-App, kein Zugriff auf den Kalender), bleibt alles weg: Dann trägt die Schnelleingabe in den Kalender von iOS ein, mit 60 Minuten Erinnerung.
        if let roh = inhalt["kals"] as? [[String: Any]] {
            widget["kals"] = roh.compactMap { eins -> [String: String]? in
                guard let id = eins["id"] as? String, let n = eins["n"] as? String else { return nil }
                var k = ["id": id, "n": n]
                if let f = eins["f"] as? String, f.count == 7, f.hasPrefix("#") { k["f"] = f }
                return k
            }
            widget["kal"] = inhalt["kal"] as? String ?? ""
            if let z = (inhalt["erZ"] as? NSNumber)?.doubleValue { widget["erZ"] = z }
            if let g = (inhalt["erG"] as? NSNumber)?.doubleValue { widget["erG"] = g }
        }
        // Gewichte aus Track. nach Health (ab 2.0, v160): Tag → kg, nur wenn die Web-App sie schickt (Health verbunden, Abgleich nicht abgeschaltet)
        if let gw = inhalt["gw"] as? [String: Any] {
            var liste: [String: Double] = [:]
            for (tag, wert) in gw { if Ablage.datum(tag) != nil, let kg = (wert as? NSNumber)?.doubleValue, kg >= 20, kg <= 400 { liste[tag] = kg } }
            Gesundheit.shared.gewichteSchreiben(liste)
        }
        // Ausgeschaltete Kalender (ab 1.7, v148): nur Kennungen als Text
        if let nein = inhalt["kalNein"] as? [Any] { widget["kalNein"] = nein.compactMap { $0 as? String } }
        if JSONSerialization.isValidJSONObject(widget), let daten = try? JSONSerialization.data(withJSONObject: widget), Ablage.schreiben(daten) {
            WidgetCenter.shared.reloadAllTimelines()
            // Ist gerade die Schnelleingabe offen, liest sie die Konten neu: Nach einem Kaltstart aus dem Widget kommt der Stand erst jetzt
            NotificationCenter.default.post(name: Halter.standNeu, object: nil)
        }
    }

    /// planerpunkt://neu/ausgabe (oder notiz, gewicht) öffnet das Blatt. planerpunkt://lauf?km=5,2&min=31&puls=150 trägt einen Lauf ein
    /// (dazu wahlweise t = Beginn in Sekunden seit 1970 und laufband=1); gedacht für Kurzbefehle.
    @objc func adresse() {
        guard bereit, let url = Halter.wartend else { return }
        Halter.wartend = nil
        let angaben = URLComponents(url: url, resolvingAgainstBaseURL: false)?.queryItems ?? []
        let wert = { (name: String) -> String? in angaben.first(where: { $0.name == name })?.value }
        let zahl = { (name: String) -> Double? in Double((wert(name) ?? "").replacingOccurrences(of: ",", with: ".")) }
        if url.host == "neu" {
            rufe("neu", wert("was") ?? url.lastPathComponent)
        } else if url.host == "lauf", let km = zahl("km"), let minuten = zahl("min") {
            let beginn = (zahl("t") ?? Date().timeIntervalSince1970) * 1000
            var lauf: [String: Any] = ["id": "k\(Int(beginn / 60000))", "t": beginn, "m": km * 1000, "s": minuten * 60, "k": wert("laufband") == "1" ? "in" : "out"]
            if let puls = zahl("puls") { lauf["hr"] = puls }
            rufe("laeufe", [lauf])
        }
    }

    /// Holt die neueste Web-App. Ist sie neuer als die gespeicherte, wird sie gespeichert und vorgemerkt; gezeigt wird sie, sobald die App im Hintergrund ist (siehe zeigen).
    @objc func aktualisieren() {
        guard Date().timeIntervalSince(zuletzt) > 600 else { return }
        zuletzt = Date()
        let anfrage = URLRequest(url: Web.quelle, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 20)
        URLSession.shared.dataTask(with: anfrage) { daten, antwort, _ in
            // Nur eine ganze Seite (Audit 5.12.): Die Nummer steht im ersten Viertel, ein abgebrochener Download hätte sie, aber kein Script
            guard let daten = daten, (antwort as? HTTPURLResponse)?.statusCode == 200, daten.count > 50_000, String(decoding: daten.suffix(64), as: UTF8.self).contains("</html>") else { return }
            let neu = Web.version(daten)
            guard neu > Web.version(Web.seite()) else { return }
            try? daten.write(to: Web.geladen, options: .atomic)
            DispatchQueue.main.async { self.wartet = neu }
        }.resume()
    }

    /// Adressen außerhalb der App öffnet Safari. Andere Sprünge der Hauptseite (z. B. auf eine Datei) werden
    /// abgelehnt: Sonst stünde statt der App eine fremde Seite ohne Zurück-Knopf im Fenster.
    func webView(_ webView: WKWebView, decidePolicyFor aktion: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = aktion.request.url, aktion.targetFrame?.isMainFrame != false else { return decisionHandler(.allow) }
        if url.scheme == Web.scheme { return decisionHandler(.allow) }
        if url.scheme == "https" || url.scheme == "http" || url.scheme == "mailto" { UIApplication.shared.open(url) }
        decisionHandler(.cancel)
    }

    /// Ergänzt das Ergebnis aus der Web-App um das, was die Hülle selbst weiß: Verbindung, Ablage für das Widget, Plan der Mitteilungen
    private func pruefungSchreiben(_ ausWeb: String, lauf: String, gym: String, kalender: String) {
        var text = ausWeb
        if var alles = (try? JSONSerialization.jsonObject(with: Data(ausWeb.utf8))) as? [String: Any] {
            alles["bruecke"] = standDa
            alles["gruppe"] = Ablage.datei != nil
            alles["widgetTage"] = Ablage.lesen()?.tage.count ?? -1
            // Eingang: Jeder Start merkt eine Notiz vor, der dritte hakt vorher eine ab (siehe probeEingang). Nach dem dritten Start: 2 Notizen, nichts mehr vorgemerkt.
            alles["notizenZahl"] = Ablage.lesen()?.nz?.count ?? -1
            // Für die Frage beim Bezahlen und das Widget „Überblick“ (ab 1.2): Kategorien gibt es immer, Zahlen mindestens für Gym und den Lauf der Probe
            alles["kats"] = Ablage.lesen()?.kats?.count ?? -1
            // Händler, die die App selbst einsortiert (ab 1.4): Die Wörter liegen im Stand, und „REWE Markt GmbH“ passt, „Parallel“ nicht auf „aral“
            alles["muster"] = (Ablage.lesen()?.muster?.count ?? 0) > 20 && Ablage.passt("rewe markt gmbh", "rewe") && !Ablage.passt("parallel", "aral") && Ablage.passt("stadtapotheke", "*apotheke") && !Ablage.passt("admiral", "dm")
            alles["zahlen"] = Ablage.lesen()?.zahlen?.count ?? -1
            alles["eingangRest"] = Ablage.eingang().count
            // Sicherung von selbst: Spätestens beim Verlassen nach dem ersten Start schickt die Web-App ihre Sicherung (dann ist eine Notiz da).
            // Je Tag gibt es eine Datei: Nach dem dritten Start liegt genau eine in „Dokumente“, lesbar und von Track.
            alles["sicherungen"] = Sicherung.dateien(in: Sicherung.ordner).count
            alles["sicherungOk"] = Sicherung.neuesteLesbar()
            alles["health"] = Gesundheit.shared.zustand
            // Live-Aktivität (ab 2.0): Die Probe beim Laden startet eine; zwei Sekunden später läuft genau eine (danach endet sie wieder)
            alles["live"] = TrainingLive.anzahl
            TrainingLive.ende()
            // Läufe von der Uhr (Uhr.swift): erst die reine Rechnung, dann der ganze Weg bis in den Speicher der Web-App (siehe Laufbuch.probe):
            // nach dem dritten Start genau ein Lauf mit 850 m, 300 s und Puls 145
            alles["uhrRechnung"] = Laufbuch.pruefung()
            alles["lauf"] = lauf
            // Krafttraining von der Uhr (Gym.swift): erst die reine Rechnung, dann der ganze Weg bis in den Speicher der Web-App (siehe Gymbuch.probe):
            // nach dem dritten Start für heute genau ein Training mit 1800 s und Puls 135
            alles["gymRechnung"] = Gymbuch.pruefung()
            alles["gym"] = gym
            // Kalender (Kalender.swift, ab 1.3): anlegen, lesen, ändern, löschen im Kalender des Simulators („an|1|60|30|1|0“),
            // dazu, was davon in der Web-App angekommen ist (Zustand und ob eine Liste da ist: „an|liste“)
            alles["kalender"] = Termine.shared.pruefung()
            // Schnelleingabe „Termin“ (ab 1.6): Tag und Uhrzeit aus dem Satz, Rechnung in TerminLesen.pruefung()
            alles["terminLesen"] = TerminLesen.pruefung()
            // Server (ab 3.5): welche Namen hochgeladen werden dürfen, und die Rechnung für den Schlaf (siehe Gesundheit.schlafPruefung)
            alles["server"] = Hochladen.pruefung() + "|" + Gesundheit.schlafPruefung()
            // Nacht (ab 3.8): Hauptschlaf ohne Mittagsschlaf, Zuordnung einer Messung zur Nacht (siehe Gesundheit.nachtPruefung)
            alles["nacht"] = Gesundheit.nachtPruefung()
            // Schlafphasen (ab 3.8): nur die Quelle mit Phasen, beschnitten, Überlappung einmal (siehe Gesundheit.phasenPruefung)
            alles["phasen"] = Gesundheit.phasenPruefung()
            // Stücke der Nacht (ab 4.1): wie oft wach (nicht am Rand), längstes Tief am Stück (siehe Gesundheit.stueckePruefung)
            alles["stuecke"] = Gesundheit.stueckePruefung()
            alles["kalenderWeb"] = kalender
            // Rechnung: Sicherung fällig am 20.11.2026, jetzt 17.11. mittags → 5 Termine, der erste am 20.11. um 18 Uhr, der zweite am 23.11.
            let jetzt = Calendar.current.date(from: DateComponents(year: 2026, month: 11, day: 17, hour: 12)) ?? Date()
            let plan = Mitteilungen.plan(sicherung: "2026-11-20", ablauf: jetzt.addingTimeInterval(4 * 86400), jetzt: jetzt)
            let form = DateFormatter(); form.dateFormat = "dd.MM. HH:mm"
            alles["plan"] = plan.map { $0.id + " " + form.string(from: $0.wann) }.joined(separator: ", ")
            if let daten = try? JSONSerialization.data(withJSONObject: alles), let neu = String(data: daten, encoding: .utf8) { text = neu }
        }
        let datei = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0].appendingPathComponent("pruefung.json")
        try? text.write(to: datei, atomically: true, encoding: .utf8)
    }

    /// Selbsttest: stellt nach, was Widget und Kurzbefehle tun. Jeder Start merkt eine Notiz vor; gibt es schon zwei, wird vorher die älteste abgehakt.
    /// Läuft vor dem Laden der Seite, damit die Web-App alles beim Start übernimmt.
    static func probeEingang() {
        if let notizen = Ablage.lesen()?.nz, notizen.count >= 2, let aelteste = notizen.first { Ablage.notizWeg(aelteste.id) }   // seit 1.5 steht die älteste vorn
        Ablage.notizDazu("Notiz aus dem Selbsttest")
    }

    /// Selbsttest für den Bau (Start mit „-pruefen“): schreibt nach Documents/pruefung.json, ob die Seite geladen ist,
    /// der wievielte Start es laut Speicher der Web-App ist (zählt er nicht hoch, überlebt der Speicher den Neustart nicht),
    /// ob Teilen (für die Sicherung) verfügbar ist und wie die Seite im Fenster liegt.
    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        guard CommandLine.arguments.contains("-pruefen") else { return }
        TrainingLive.melden(["an": true, "titel": "Torso A", "ue": "Bankdrücken", "satz": "Satz 2 von 3", "emp": "85 kg × 8", "nr": "Übung 1 von 6",
                             "start": Date().addingTimeInterval(-1500).timeIntervalSince1970 * 1000, "last": Date().addingTimeInterval(-75).timeIntervalSince1970 * 1000])
        let js = """
        (function () {
          try {
            var starts = Number(localStorage.getItem('takt.probe') || 0) + 1;
            localStorage.setItem('takt.probe', String(starts));
            var datei = new File(['{}'], 'a.json', { type: 'application/json' });
            var mass = document.createElement('div');
            mass.style.cssText = 'position:fixed;top:0;left:0;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom) 0';
            document.body.appendChild(mass);
            var rand = getComputedStyle(mass), leiste = document.querySelector('.tabs').getBoundingClientRect();
            var ergebnis = { adresse: location.href, herkunft: location.origin, version: document.querySelector('.ver').textContent, starts: starts,
              teilen: typeof navigator.share, dateienTeilen: !!(navigator.canShare && navigator.canShare({ files: [datei] })),
              serviceWorker: 'serviceWorker' in navigator, huelle: typeof window.TrackHuelle, bereiche: document.querySelectorAll('.tab').length,
              fenster: innerWidth + 'x' + innerHeight, randOben: rand.paddingTop, randUnten: rand.paddingBottom, leisteUnten: Math.round(leiste.bottom),
              text: document.querySelector('#v-heute').innerText.replace(/\\s+/g, ' ').slice(0, 160) };
            mass.remove();
            return JSON.stringify(ergebnis);
          } catch (e) { return 'Fehler: ' + e; }
        })()
        """
        webView.evaluateJavaScript(js) { ergebnis, fehler in
            // Kurz warten: Die Web-App schickt ihren Stand 0,3 Sekunden nach dem Laden. Die Läufe werden erst danach gezählt (Vorgemerktes kommt nach „bereit“ an):
            // Anzahl, dazu vom ersten Meter, Sekunden und Puls
            let laeufe = "(function () { try { var r = (JSON.parse(localStorage.getItem('takt.v1') || '{}').T || {}).runs || {}, k = Object.keys(r).filter(function (i) { return r[i]; }); return k.length + '|' + (k.length ? r[k[0]].m + '|' + r[k[0]].s + '|' + r[k[0]].hr : ''); } catch (e) { return 'Fehler: ' + e; } })()"
            // Trainings von der Uhr: Anzahl der Tage mit Werten, dazu vom ersten Sekunden und Puls
            let trainings = "(function () { try { var u = (JSON.parse(localStorage.getItem('takt.v1') || '{}').K || {}).uhr || {}, k = Object.keys(u).filter(function (i) { return u[i]; }); return k.length + '|' + (k.length ? u[k[0]].s + '|' + u[k[0]].hr : ''); } catch (e) { return 'Fehler: ' + e; } })()"
            // Termine: was die Web-App sich aus dem Kalender gemerkt hat (Zustand und ob eine Liste dabei war)
            let termine = "(function () { try { var k = JSON.parse(localStorage.getItem('takt.termine') || '{}'); return (k.recht || '') + '|' + (Array.isArray(k.liste) ? 'liste' : ''); } catch (e) { return 'Fehler: ' + e; } })()"
            DispatchQueue.main.asyncAfter(deadline: .now() + 2) {
                webView.evaluateJavaScript(laeufe) { lauf, _ in
                    webView.evaluateJavaScript(trainings) { gym, _ in
                        webView.evaluateJavaScript(termine) { kalender, _ in
                            self.pruefungSchreiben((ergebnis as? String) ?? "Fehler: \(String(describing: fehler))", lauf: (lauf as? String) ?? "", gym: (gym as? String) ?? "", kalender: (kalender as? String) ?? "")
                        }
                    }
                }
            }
        }
    }
}
