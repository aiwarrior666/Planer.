import Foundation
import SwiftUI
import UserNotifications

/// Das Profil, mit dem die App signiert wurde (liegt bei Installationen über AltStore in der App). Daraus: wann sie abläuft und was freigegeben ist.
enum Profil {
    static let inhalt: [String: Any]? = {
        guard let ort = Bundle.main.url(forResource: "embedded", withExtension: "mobileprovision"), let daten = try? Data(contentsOf: ort),
              let text = String(data: daten, encoding: .isoLatin1), let anfang = text.range(of: "<?xml"), let ende = text.range(of: "</plist>") else { return nil }
        let liste = try? PropertyListSerialization.propertyList(from: Data(text[anfang.lowerBound..<ende.upperBound].utf8), options: [], format: nil)
        return liste as? [String: Any]
    }()

    static var ablauf: Date? { inhalt?["ExpirationDate"] as? Date }
    /// Mit AltStore installiert (es schreibt seine Schlüssel in die Info.plist), sonst mit Xcode vom Mac (ios/mac.sh) oder über das Entwickler-Konto
    static var ueberAltStore: Bool { Bundle.main.object(forInfoDictionaryKey: "ALTDeviceID") != nil || Bundle.main.object(forInfoDictionaryKey: "ALTAppGroups") != nil }
    static func darf(_ recht: String) -> Bool { (inhalt?["Entitlements"] as? [String: Any])?[recht] != nil }
}

/// Lokale Mitteilungen ohne Ton: Sicherung fällig, App läuft ab
enum Mitteilungen {
    struct Termin {
        let id: String
        let wann: Date
        let titel: String
        let text: String
    }

    /// Reine Rechnung (der Selbsttest prüft sie):
    /// Sicherung: am Tag der Fälligkeit um 18 Uhr, danach alle drei Tage wieder, höchstens fünf im Voraus. Wird gesichert, plant die App neu.
    /// Fällig heißt: Seit sieben Tagen liegt keine Sicherung außerhalb der App. Legt die App von selbst eine Kopie in einen gewählten Ordner,
    /// schickt die Web-App keinen Tag (leer), und es gibt keine Mitteilung. Was zu tun ist (Ordner wählen oder von Hand sichern), steht im Kalender oben.
    /// Ablauf: einen Tag bevor die App abläuft. Mit kostenloser Apple-ID geht Erneuern erst nach dem Ablauf (5.12.); er erneuert von Hand, ohne Aufgabe am Mac.
    static func plan(sicherung: String, ablauf: Date?, jetzt: Date = Date()) -> [Termin] {
        var liste: [Termin] = []
        let kalender = Calendar.current
        if let tag = Ablage.datum(sicherung), let erste = kalender.date(bySettingHour: 18, minute: 0, second: 0, of: tag) {
            var k = 0
            while liste.count < 5 && k < 400 {
                if let wann = kalender.date(byAdding: .day, value: 3 * k, to: erste), wann > jetzt {
                    liste.append(Termin(id: "sicherung-\(liste.count)", wann: wann, titel: "Sicherung fällig", text: "Seit einer Woche gibt es keine neue Sicherung außerhalb der App. Öffne Planer., oben steht, was zu tun ist."))
                }
                k += 1
            }
        }
        if let ablauf = ablauf, let wann = kalender.date(byAdding: .hour, value: -24, to: ablauf), wann > jetzt {
            liste.append(Termin(id: "ablauf", wann: wann, titel: "Planer. läuft morgen ab", text: Profil.ueberAltStore
                ? "Öffne SideStore (LocalDevVPN an) und tippe auf „Refresh All“."
                : "Erneuern geht erst nach dem Ablauf: dann am Mac im Terminal bash ~/Claude/GitHub/Planer./ios/mac.sh"))
        }
        return liste
    }

    /// Kennungen, die beim Neuplanen gestrichen werden
    static let planKennungen = (0..<5).map { "sicherung-\($0)" } + ["ablauf"]

    /// Fragt beim ersten Mal nach der Erlaubnis und ersetzt die geplanten Mitteilungen des Plans durch den neuen Plan.
    static func planen(sicherung: String, ablauf: Date?) {
        let zentrale = UNUserNotificationCenter.current()
        zentrale.requestAuthorization(options: [.alert]) { erlaubt, _ in
            zentrale.removePendingNotificationRequests(withIdentifiers: planKennungen)
            guard erlaubt else { return }
            for termin in plan(sicherung: sicherung, ablauf: ablauf) {
                let inhalt = UNMutableNotificationContent()
                inhalt.title = termin.titel
                inhalt.body = termin.text
                let zeit = Calendar.current.dateComponents([.year, .month, .day, .hour, .minute], from: termin.wann)
                zentrale.add(UNNotificationRequest(identifier: termin.id, content: inhalt, trigger: UNCalendarNotificationTrigger(dateMatching: zeit, repeats: false)))
            }
        }
    }
}

/// Nur für das Bild aus dem Simulator (Start mit „-widgetbild“): alle Widgets mit Beispielen in den Größen des iPhones. „-widgetleer“ zeigt sie ohne Daten.
struct WidgetVorschau: View {
    var body: some View {
        let leer = CommandLine.arguments.contains("-widgetleer"), f = Farben(leer ? Stand(wg: "g") : nil)
        let jetzt = Calendar.current.startOfDay(for: Date()).addingTimeInterval(10 * 3600)
        let nz = leer ? [] : Stand.beispiel.nz ?? [], termine: [WidgetTermin]? = leer ? nil : Tagesblick.beispiel(jetzt)
        ScrollView {
            VStack(spacing: 14) {
                kachel(KombiAnsicht(notizen: nz, zahl: nz.count, termine: termine, jetzt: jetzt, f: f), f, 338, 354)
                kachel(KalenderGross(termine: termine, jetzt: jetzt, f: f), f, 338, 354)
                HStack(spacing: 22) {
                    kachel(KalenderKlein(termine: termine, jetzt: jetzt, f: f), f, 158, 158)
                    kachel(NotizenAnsicht(notizen: nz, zahl: nz.count, jetzt: jetzt, klein: true, f: f), f, 158, 158)
                }
                kachel(KalenderMittel(termine: termine, jetzt: jetzt, f: f), f, 338, 158)
                kachel(NotizenAnsicht(notizen: nz, zahl: nz.count, jetzt: jetzt, klein: false, f: f), f, 338, 158)
                HStack(spacing: 14) {
                    NotizenSperr(notizen: nz, zahl: nz.count, rund: true).frame(width: 64, height: 64)
                    TerminSperr(termine: termine, jetzt: jetzt, zeile: false).frame(width: 150, height: 64)
                }
            }
            .padding(.vertical, 60).frame(maxWidth: .infinity)
        }
        .defaultScrollAnchor(CommandLine.arguments.contains("-widgetunten") ? .bottom : .top)
        .background(LinearGradient(colors: [Color(0x27324A), Color(0x0B0D14)], startPoint: .top, endPoint: .bottom)).ignoresSafeArea()
        .environment(\.colorScheme, .dark)
    }

    private func kachel<Inhalt: View>(_ inhalt: Inhalt, _ f: Farben, _ breite: CGFloat, _ hoehe: CGFloat) -> some View {
        inhalt.padding(16).frame(width: breite, height: hoehe).background(WidgetGrund(f: f)).clipShape(RoundedRectangle(cornerRadius: 22, style: .continuous))
            .overlay(RoundedRectangle(cornerRadius: 22, style: .continuous).strokeBorder(Color.white.opacity(0.13), lineWidth: 1))
    }
}
