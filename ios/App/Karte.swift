import SwiftUI
import MapKit

/// Karte eines Laufs mit Apple Karten (ab 4.2, Cardio neu, PLAN-CARDIO.md Scheibe 2). MapKit JS bräuchte ein bezahltes Entwicklerkonto, darum zeichnet die App selbst:
/// - bild: ein Kartenbild mit der Strecke für die Seite (Nachricht { art: 'karte' }), als JPEG in einer data-Adresse, in Bildpunkten des Geräts.
/// - zeigen: die Karte im Vollbild zum Verschieben und Zoomen (Nachricht { art: 'karteVoll' }).
/// Punkte wie in Gesundheit.vereinfacht: [Breite, Länge, Sekunde ab Beginn, Höhe]. Die Strecke ist nach Tempo gefärbt wie in Apples Fitness (langsam rot, schnell grün), wenn stil „tempo“ ist, sonst einfarbig.
enum Karte {
    /// Kartenbilder in Arbeit (nur auf dem Hauptfaden angefasst)
    private static var laufend: [UUID: MKMapSnapshotter] = [:]

    private static func ort(_ p: [Double]) -> CLLocationCoordinate2D { CLLocationCoordinate2D(latitude: p[0], longitude: p[1]) }

    /// Ausschnitt um alle Punkte, mit Rand (rand als Anteil der Spanne, mindestens 150 m)
    private static func ausschnitt(_ punkte: [[Double]], rand: Double) -> MKCoordinateRegion {
        let br = punkte.map { $0[0] }, la = punkte.map { $0[1] }
        let mitte = CLLocationCoordinate2D(latitude: (br.min()! + br.max()!) / 2, longitude: (la.min()! + la.max()!) / 2)
        let sb = max((br.max()! - br.min()!) * (1 + rand * 2), 0.0015), sl = max((la.max()! - la.min()!) * (1 + rand * 2), 0.0015)
        return MKCoordinateRegion(center: mitte, span: MKCoordinateSpan(latitudeDelta: sb, longitudeDelta: sl))
    }

    /// Tempo je Stück zwischen zwei Punkten in m/s (0, wo die Zeit fehlt)
    private static func tempi(_ punkte: [[Double]]) -> [Double] {
        (1..<punkte.count).map { i in
            let a = CLLocation(latitude: punkte[i - 1][0], longitude: punkte[i - 1][1]), b = CLLocation(latitude: punkte[i][0], longitude: punkte[i][1])
            let dt = punkte[i][2] - punkte[i - 1][2]
            return dt > 0 ? b.distance(from: a) / dt : 0
        }
    }

    /// Farbe für ein Tempo zwischen dem langsamsten und schnellsten Zehntel: rot → gelb → grün
    private static func farbe(_ v: Double, _ lo: Double, _ hi: Double) -> UIColor {
        let t = hi > lo ? max(0, min(1, (v - lo) / (hi - lo))) : 0.5
        return UIColor(hue: CGFloat(0.33 * t), saturation: 0.9, brightness: 0.95, alpha: 1)   // wie in Fitness: langsam rot, über gelb, schnell grün
    }

    private static func grenzen(_ v: [Double]) -> (Double, Double) {
        let s = v.filter { $0 > 0 }.sorted()
        guard s.count >= 3 else { return (0, 1) }
        return (s[s.count / 10], s[s.count * 9 / 10])
    }

    /// Kartenbild. stil „ohne“ (ab dem eigenen Design 18.12.): nur die Karte, die Seite zeichnet die Strecke selbst darüber (gefärbt nach Tempo, Puls oder Höhe, mit Punkt beim Ablesen);
    /// dafür kommt xy mit: die Lage jedes Punkts im Bild in Punkten (nicht Bildpunkten). Sonst zeichnet die App die Strecke ins Bild (tempo: nach Tempo gefärbt, sonst grün).
    static func bild(_ punkte: [[Double]], breite: Double, hoehe: Double, dunkel: Bool, stil: String, _ fertig: @escaping (String?, [[Double]]) -> Void) {
        guard punkte.count >= 2, breite >= 40, hoehe >= 40, breite <= 1200, hoehe <= 1200 else { return fertig(nil, []) }
        let o = MKMapSnapshotter.Options()
        o.region = ausschnitt(punkte, rand: 0.12)
        o.size = CGSize(width: breite, height: hoehe)
        o.scale = UIScreen.main.scale
        o.mapType = .standard
        o.pointOfInterestFilter = .excludingAll
        o.traitCollection = UITraitCollection(userInterfaceStyle: dunkel ? .dark : .light)
        // Das Werkzeug festhalten, bis es geantwortet hat (Prüfer 19.12.: ohne Halt kann iOS es vorher freigeben, dann käme nie eine Antwort)
        let werkzeug = MKMapSnapshotter(options: o), kennung = UUID()
        laufend[kennung] = werkzeug
        werkzeug.start(with: .global(qos: .userInitiated)) { schnapp, _ in
            DispatchQueue.main.async { laufend[kennung] = nil }
            guard let schnapp = schnapp else { return fertig(nil, []) }
            let xy = punkte.map { schnapp.point(for: ort($0)) }
            let bild = UIGraphicsImageRenderer(size: o.size, format: { let f = UIGraphicsImageRendererFormat(); f.scale = o.scale; return f }()).image { ctx in
                schnapp.image.draw(at: .zero)
                guard stil != "ohne" else { return }
                let c = ctx.cgContext
                c.setLineCap(.round); c.setLineJoin(.round)
                // Schatten unter der Linie, damit sie auf jeder Karte steht
                c.setStrokeColor(UIColor.black.withAlphaComponent(dunkel ? 0.55 : 0.25).cgColor); c.setLineWidth(6)
                c.addLines(between: xy); c.strokePath()
                if stil == "tempo" {
                    let v = tempi(punkte), (lo, hi) = grenzen(v)
                    c.setLineWidth(3.5)
                    for i in 1..<xy.count {
                        c.setStrokeColor(farbe(v[i - 1], lo, hi).cgColor)
                        c.move(to: xy[i - 1]); c.addLine(to: xy[i]); c.strokePath()
                    }
                } else {
                    c.setStrokeColor(UIColor(red: 0.19, green: 0.82, blue: 0.53, alpha: 1).cgColor); c.setLineWidth(3.5)
                    c.addLines(between: xy); c.strokePath()
                }
                // Start (weißer Punkt mit grünem Kern) und Ziel (weißer Punkt mit dunklem Kern)
                for (p, kern) in [(xy.first!, UIColor(red: 0.19, green: 0.82, blue: 0.53, alpha: 1)), (xy.last!, UIColor(white: 0.12, alpha: 1))] {
                    c.setFillColor(UIColor.white.cgColor); c.fillEllipse(in: CGRect(x: p.x - 6, y: p.y - 6, width: 12, height: 12))
                    c.setFillColor(kern.cgColor); c.fillEllipse(in: CGRect(x: p.x - 3.5, y: p.y - 3.5, width: 7, height: 7))
                }
            }
            guard let jpg = bild.jpegData(compressionQuality: 0.82) else { return fertig(nil, []) }
            fertig("data:image/jpeg;base64," + jpg.base64EncodedString(), xy.map { p -> [Double] in [(Double(p.x) * 10).rounded() / 10, (Double(p.y) * 10).rounded() / 10] })
        }
    }

    /// Vollbild über allem, was gerade oben liegt; ein zweites kommt nicht dazu
    static func zeigen(_ punkte: [[Double]], titel: String, stil: String, von halter: UIViewController?) {
        guard punkte.count >= 2, var oben = halter else { return }
        while let weiter = oben.presentedViewController { oben = weiter }
        guard !(oben is UIHostingController<KartenAnsicht>) else { return }
        let ansicht = UIHostingController(rootView: KartenAnsicht(punkte: punkte, titel: titel, stil: stil))
        ansicht.modalPresentationStyle = .fullScreen
        oben.present(ansicht, animated: true)
    }

    /// Stücke gleicher Farbe für die Vollbildkarte (bei „tempo“ höchstens 300 Stücke, sonst eins)
    fileprivate static func stuecke(_ punkte: [[Double]], _ stil: String) -> [([CLLocationCoordinate2D], Color)] {
        let gruen = Color(red: 0.19, green: 0.82, blue: 0.53)
        guard stil == "tempo" else { return [(punkte.map(ort), gruen)] }
        let v = tempi(punkte), (lo, hi) = grenzen(v)
        return (1..<punkte.count).map { i in ([ort(punkte[i - 1]), ort(punkte[i])], Color(uiColor: farbe(v[i - 1], lo, hi))) }
    }

    fileprivate static func region(_ punkte: [[Double]]) -> MKCoordinateRegion { ausschnitt(punkte, rand: 0.2) }
}

/// Vollbildkarte: Strecke, Start und Ziel, Knopf zum Schließen oben rechts
struct KartenAnsicht: View {
    let punkte: [[Double]]
    let titel: String
    let stil: String
    @Environment(\.dismiss) private var weg

    var body: some View {
        ZStack(alignment: .topTrailing) {
            Map(initialPosition: .region(Karte.region(punkte))) {
                ForEach(Array(Karte.stuecke(punkte, stil).enumerated()), id: \.offset) { _, s in
                    MapPolyline(coordinates: s.0).stroke(s.1, style: StrokeStyle(lineWidth: 4, lineCap: .round, lineJoin: .round))
                }
                Annotation("Start", coordinate: CLLocationCoordinate2D(latitude: punkte[0][0], longitude: punkte[0][1])) {
                    Circle().fill(Color(red: 0.19, green: 0.82, blue: 0.53)).frame(width: 12, height: 12).overlay(Circle().stroke(.white, lineWidth: 2.5))
                }
                Annotation("Ziel", coordinate: CLLocationCoordinate2D(latitude: punkte[punkte.count - 1][0], longitude: punkte[punkte.count - 1][1])) {
                    Circle().fill(Color(white: 0.12)).frame(width: 12, height: 12).overlay(Circle().stroke(.white, lineWidth: 2.5))
                }
            }
            .mapStyle(.standard(elevation: .realistic, pointsOfInterest: .excludingAll))
            .ignoresSafeArea()
            Button { weg() } label: {
                Image(systemName: "xmark").font(.system(size: 15, weight: .semibold)).frame(width: 44, height: 44)
            }
            .buttonStyle(.plain)
            .background(.ultraThinMaterial, in: Circle())
            .padding(.trailing, 16).padding(.top, 8)
            .accessibilityLabel("Karte schließen")
        }
        .overlay(alignment: .top) {
            Text(titel).font(.system(size: 15, weight: .semibold)).padding(.horizontal, 14).padding(.vertical, 8)
                .background(.ultraThinMaterial, in: Capsule()).padding(.top, 14)
        }
    }
}
