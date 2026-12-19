import Foundation
import HealthKit
import CoreLocation
import UIKit
import UserNotifications

/// Apple Health (ab 2.0 ausgebaut). Geht nur, wenn die Installation die Freigabe für Health trägt (steht im Profil): mit Xcode auf dem Mac
/// (ios/mac.sh) oder mit dem Entwickler-Konto. AltStore lässt sie beim Signieren weg; dann bleibt hier alles ohne Wirkung, und die Kurzbefehle tragen weiter ein.
///
/// Was von selbst kommt, ohne Kurzbefehle:
/// - Läufe (Strecke, Dauer, Puls) beim Öffnen und, mit der Freigabe für den Hintergrund, gleich nach dem Lauf, dazu eine Mitteilung mit der Frage nach der Art
///   („Zone 2“ oder „Intervall/Schwelle“ direkt in der Mitteilung).
/// - Gym-Einheiten von der Uhr (Krafttraining): Dauer und Puls im Blatt der Einheit dieses Tages.
/// - Ab 2.8 zu jedem Lauf die Details (Strecke und Puls in Abschnitten von 10 s, Laufwerte der Uhr), dazu VO2max und Ruhepuls: Die Web-App fragt danach und rechnet selbst.
/// - Gewicht aus anderen Apps (z. B. einer Waage); seine eigenen Einträge aus Track. gehen nach Health (abschaltbar in der App, dann schickt sie keine).
final class Gesundheit {
    static let shared = Gesundheit()
    private let lager = HKHealthStore()
    private let merker = "health.verbunden"
    /// Welche Arten zuletzt erfragt wurden (2 = ab 2.0 mit Gewicht, 3 = ab 2.8 mit Laufwerten, VO2max und Ruhepuls, 4 = ab 3.5 mit Schlaf und HRV,
    /// 5 = ab 3.8 mit SpO2, Atemfrequenz und Handgelenktemperatur, 7 = ab 3.9 mit Trainingsminuten). Kommen neue dazu, fragt iOS einmal nach genau diesen.
    private let gefragt = "health.gefragt"
    private var artenStand: Int { rmssd == nil ? 8 : 9 }   // je eins mehr, sobald iOS die HRV als RMSSD kennt (iOS 27); 3.8 merkte 5 oder 6, also fragt iOS nach 3.9 einmal neu; ab 4.2 eins mehr für die Strecke (GPS)
    /// Ab diesem Stand kennt iOS die Strecke der Läufe (ab 4.2, für route)
    private var routeStand: Int { rmssd == nil ? 8 : 9 }
    /// Ab diesem Stand kennt iOS die Laufwerte (für details)
    private let detailsStand = 3
    /// Körperwerte je Tag (ab 3.5): einmal das ganze letzte Jahr, danach nur noch die letzten 14 Tage. Ab 3.8 ein neuer Merker: Mit den Werten der Nacht kommt das Jahr noch einmal;
    /// ab 3.9 wieder, damit Schritte und Trainingsminuten des Jahres kommen (für das Track.-Alter); ab 4.1 wieder, damit Wachphasen und längstes Tief je Nacht für das Jahr kommen.
    private let koerperVoll = "health.koerperVoll.4.2"   // ab 4.2 wieder: aktive und Ruheenergie je Tag (ka, kb) für das Jahr
    /// Kennungen der Trainings, die schon über den Hintergrund vorgemerkt wurden (die letzten 100)
    private let gemeldet = "health.gemeldet"
    /// Gewichte, die Track. selbst nach Health geschrieben hat: Tag → kg
    private let geschrieben = "health.gewichte"
    private var beobachtet = false
    private let reihe = DispatchQueue(label: "track.health")

    /// „fehlt“: in dieser Installation nicht freigegeben · „kann“: freigegeben, noch nicht verbunden · „an“: verbunden
    var zustand: String {
        guard HKHealthStore.isHealthDataAvailable(), Profil.darf("com.apple.developer.healthkit") else { return "fehlt" }
        return UserDefaults.standard.bool(forKey: merker) ? "an" : "kann"
    }

    /// Details der Läufe (ab 2.9 in info()): erst wenn iOS nach den Arten dieser Fassung gefragt hat. Vorher lieferte Health Strecke und Puls, aber keine Laufwerte,
    /// und die Web-App hielte den Lauf für fertig (Prüfung 8.12.).
    var details: Bool { zustand == "an" && UserDefaults.standard.integer(forKey: gefragt) >= detailsStand }

    /// Strecke der Läufe (ab 4.2 in info()): erst wenn iOS nach der Strecke gefragt hat. Dann holt die Web-App die Details aller Läufe einmal neu, jetzt mit Strecke.
    var route: Bool { details && UserDefaults.standard.integer(forKey: gefragt) >= routeStand }

    /// Darf iOS die App wecken, sobald die Uhr ein Training liefert? Nur mit dieser Freigabe im Profil.
    var hintergrund: Bool { zustand == "an" && Profil.darf("com.apple.developer.healthkit.background-delivery") }

    private let puls = HKQuantityType(.heartRate)
    private let strecke = HKQuantityType(.distanceWalkingRunning)
    private let gewicht = HKQuantityType(.bodyMass)
    private let schritte = HKQuantityType(.stepCount)
    private let schrittlaenge = HKQuantityType(.runningStrideLength)
    private let bodenkontakt = HKQuantityType(.runningGroundContactTime)
    private let hub = HKQuantityType(.runningVerticalOscillation)
    private let leistung = HKQuantityType(.runningPower)
    private let vo2max = HKQuantityType(.vo2Max)
    private let ruhepuls = HKQuantityType(.restingHeartRate)
    private let schlaf = HKCategoryType(.sleepAnalysis)
    private let streckeGPS = HKSeriesType.workoutRoute()                 // ab 4.2: GPS-Punkte eines Trainings (Karte in der Web-App)
    private let kalorien = HKQuantityType(.activeEnergyBurned)            // ab 4.2: aktive Kilokalorien eines Laufs (Kopf der Lauf-Seite wie in Fitness) und je Tag (ka, Belastung)
    private let ruheEnergie = HKQuantityType(.basalEnergyBurned)          // ab 4.2: Ruheenergie je Tag (kb; Gesamtenergie = ka + kb, wie in Bevel)
    private let hrv = HKQuantityType(.heartRateVariabilitySDNN)
    private let sauerstoff = HKQuantityType(.oxygenSaturation)            // ab 3.8: SpO2, als Anteil 0–1
    private let atem = HKQuantityType(.respiratoryRate)                   // ab 3.8: Atemzüge pro Minute, misst die Uhr im Schlaf
    private let temperatur = HKQuantityType(.appleSleepingWristTemperature)   // ab 3.8: Handgelenk im Schlaf, ein Wert je Nacht
    private let bewegung = HKQuantityType(.appleExerciseTime)              // ab 3.9: Trainingsminuten (grüner Ring) je Tag
    /// ab 3.8: HRV als RMSSD (wie Whoop sie rechnet), neu in iOS 27 mit der Series 12. Über den Namen geholt: So baut die App auch mit einem älteren Xcode, und auf älterem iOS ist sie einfach nil.
    private let rmssd = HKObjectType.quantityType(forIdentifier: HKQuantityTypeIdentifier(rawValue: "HKQuantityTypeIdentifierHeartRateVariabilityRMSSD"))
    private let proMinute = HKUnit.count().unitDivided(by: .minute())
    private var leseArten: Set<HKObjectType> {
        var arten: Set<HKObjectType> = [HKObjectType.workoutType(), puls, strecke, gewicht, schritte, schrittlaenge, bodenkontakt, hub, leistung, vo2max, ruhepuls, schlaf, hrv, sauerstoff, atem, temperatur, bewegung, streckeGPS, kalorien, ruheEnergie]
        if let r = rmssd { arten.insert(r) }
        return arten
    }

    /// Zeigt die Abfrage von Apple („Track. möchte auf Health zugreifen“). iOS zeigt sie nur für Arten, nach denen noch nie gefragt wurde.
    func verbinden(_ fertig: @escaping () -> Void) {
        guard zustand != "fehlt" else { return fertig() }
        lager.requestAuthorization(toShare: [gewicht], read: leseArten) { ok, _ in
            if ok {
                UserDefaults.standard.set(true, forKey: self.merker)
                UserDefaults.standard.set(self.artenStand, forKey: self.gefragt)
            }
            DispatchQueue.main.async {
                self.beobachten()
                fertig()
            }
        }
    }

    /// Beim Start der App: Kann die Installation Health und wurde nach den Arten dieser Fassung noch nicht gefragt, fragt sie jetzt einmal von selbst.
    /// Er will nichts einrichten müssen; die Abfrage von Apple kommt damit genau einmal nach der neuen Installation.
    func vonSelbst(_ fertig: @escaping () -> Void) {
        guard zustand != "fehlt", UserDefaults.standard.integer(forKey: gefragt) < artenStand else { return }
        verbinden(fertig)
    }

    // MARK: Läufe

    /// Ein Lauf so aufbereitet, wie die Web-App ihn erwartet (healthRuns): id, t (Beginn in ms), m (Meter), s (Sekunden), hr (Ø Puls)
    private func lauf(_ training: HKWorkout) -> [String: Any]? {
        let meter = training.statistics(for: strecke)?.sumQuantity()?.doubleValue(for: .meter()) ?? 0
        guard meter.isFinite, meter >= 50, training.duration.isFinite, training.duration > 0 else { return nil }
        var l: [String: Any] = ["id": training.uuid.uuidString, "t": training.startDate.timeIntervalSince1970 * 1000, "m": meter, "s": training.duration,
                                "k": (training.metadata?[HKMetadataKeyIndoorWorkout] as? Bool) == true ? "in" : "out"]
        if let p = mittelPuls(training) { l["hr"] = p }
        return l
    }

    private func mittelPuls(_ training: HKWorkout) -> Double? {
        guard let p = training.statistics(for: puls)?.averageQuantity()?.doubleValue(for: proMinute), p.isFinite, p >= 30, p <= 250 else { return nil }
        return p
    }

    /// Eine Gym-Einheit von der Uhr, wie gymUhr() der Web-App sie erwartet: id, t (Beginn in ms), s (Sekunden), pu (Puls als Liste)
    private func einheit(_ training: HKWorkout) -> [String: Any]? {
        guard training.duration.isFinite, training.duration >= 300 else { return nil }   // kürzer als fünf Minuten ist kein Training (wie Gymbuch)
        var g: [String: Any] = ["id": "h" + training.uuid.uuidString, "t": training.startDate.timeIntervalSince1970 * 1000, "s": training.duration]
        if let p = mittelPuls(training) { g["pu"] = [p] }
        return g
    }

    private static let krafttraining: [HKWorkoutActivityType] = [.traditionalStrengthTraining, .functionalStrengthTraining]

    /// Trainings (Laufen und Krafttraining) ab einem Zeitpunkt, der älteste zuerst; nil, wenn Health die Abfrage ablehnt (z. B. bei gesperrtem iPhone)
    private func trainings(seit: Date, _ fertig: @escaping ([HKWorkout]?) -> Void) {
        let arten = [HKQuery.predicateForWorkouts(with: .running)] + Gesundheit.krafttraining.map { HKQuery.predicateForWorkouts(with: $0) }
        let filter = NSCompoundPredicate(andPredicateWithSubpredicates: [NSCompoundPredicate(orPredicateWithSubpredicates: arten), HKQuery.predicateForSamples(withStart: seit, end: nil, options: [])])
        let abfrage = HKSampleQuery(sampleType: HKObjectType.workoutType(), predicate: filter, limit: 300, sortDescriptors: [NSSortDescriptor(key: HKSampleSortIdentifierStartDate, ascending: true)]) { _, proben, fehler in
            fertig(fehler != nil && proben == nil ? nil : (proben ?? []).compactMap { $0 as? HKWorkout })
        }
        lager.execute(abfrage)
    }

    /// Läufe und Gym-Einheiten der letzten 30 Tage, für die Web-App beim Start und beim Zurückkommen. Doppeltes sortiert sie aus (jede Kennung nur einmal).
    func trainingsHolen(_ fertig: @escaping (_ laeufe: [[String: Any]], _ gym: [[String: Any]]) -> Void) {
        guard zustand == "an", let seit = Calendar.current.date(byAdding: .day, value: -30, to: Date()) else { return fertig([], []) }
        trainings(seit: seit) { ergebnis in
            let liste = ergebnis ?? []
            let laeufe = liste.filter { $0.workoutActivityType == .running }.compactMap(self.lauf)
            let gym = liste.filter { Gesundheit.krafttraining.contains($0.workoutActivityType) }.compactMap(self.einheit)
            DispatchQueue.main.async { fertig(laeufe, gym) }
        }
    }

    // MARK: Details eines Laufs (ab 2.8)

    /// Werte eines Trainings in Abschnitten von 10 s ab seinem Beginn (höchstens drei Stunden): Summe (Strecke) oder Mittel (Puls); 0, wo nichts gemessen wurde.
    /// Gezählt wird nur, was zum Training gehört (von der Uhr aufgezeichnet), so kommt nichts doppelt vom iPhone dazu.
    /// nil, wenn Health die Abfrage ablehnt: Dann fehlt der Lauf in der Antwort, und die Web-App fragt später wieder.
    private func abschnitte(_ training: HKWorkout, _ art: HKQuantityType, _ einheit: HKUnit, summe: Bool, _ fertig: @escaping ([Double]?) -> Void) {
        let beginn = training.startDate, ende = training.endDate
        let anzahl = min(1080, Int((ende.timeIntervalSince(beginn) / 10).rounded(.up)))
        guard anzahl > 0 else { return fertig([]) }
        let abfrage = HKStatisticsCollectionQuery(quantityType: art, quantitySamplePredicate: HKQuery.predicateForObjects(from: training),
                                                  options: summe ? .cumulativeSum : .discreteAverage, anchorDate: beginn, intervalComponents: DateComponents(second: 10))
        abfrage.initialResultsHandler = { _, ergebnis, _ in
            guard let ergebnis = ergebnis else { return fertig(nil) }
            var werte = [Double](repeating: 0, count: anzahl)
            ergebnis.enumerateStatistics(from: beginn, to: ende) { stat, _ in
                let i = Int((stat.startDate.timeIntervalSince(beginn) / 10).rounded())
                guard i >= 0, i < anzahl, let menge = summe ? stat.sumQuantity() : stat.averageQuantity() else { return }
                let v = menge.doubleValue(for: einheit)
                if v.isFinite, v > 0 { werte[i] = (v * 10).rounded() / 10 }
            }
            fertig(werte)
        }
        lager.execute(abfrage)
    }

    private func mittel(_ training: HKWorkout, _ art: HKQuantityType, _ einheit: HKUnit) -> Double? {
        guard let v = training.statistics(for: art)?.averageQuantity()?.doubleValue(for: einheit), v.isFinite, v > 0 else { return nil }
        return (v * 100).rounded() / 100
    }

    /// Details zu höchstens acht Läufen, nach denen die Web-App mit ihren Kennungen fragt (laufDetails): je Lauf
    /// { id, z: 10, sp: Meter je Abschnitt, pu: Puls je Abschnitt, sl: Schrittlänge m, bk: Bodenkontakt ms, vo: vertikale Bewegung cm, pw: Leistung W, st: Schritte, hm: Höhenmeter }.
    /// Was die Uhr nicht gemessen hat, fehlt. Gerechnet (Intervalle, Zonen, Drift) wird in der Web-App.
    func laufDetails(_ kennungen: [String], _ fertig: @escaping ([[String: Any]]) -> Void) {
        let ids = Set(kennungen.prefix(8).compactMap { UUID(uuidString: $0) })
        guard details, !ids.isEmpty else { return fertig([]) }
        let abfrage = HKSampleQuery(sampleType: HKObjectType.workoutType(), predicate: HKQuery.predicateForObjects(with: ids), limit: 8, sortDescriptors: nil) { _, proben, _ in
            var aus: [String: [String: Any]] = [:]
            let gruppe = DispatchGroup(), sperre = NSLock()
            for training in (proben ?? []).compactMap({ $0 as? HKWorkout }) {
                let id = training.uuid.uuidString
                var d: [String: Any] = ["id": id, "z": 10]
                if let v = self.mittel(training, self.schrittlaenge, .meter()) { d["sl"] = v }
                if let v = self.mittel(training, self.bodenkontakt, .secondUnit(with: .milli)) { d["bk"] = v }
                if let v = self.mittel(training, self.hub, .meterUnit(with: .centi)) { d["vo"] = v }
                if let v = self.mittel(training, self.leistung, .watt()) { d["pw"] = v }
                if let v = training.statistics(for: self.schritte)?.sumQuantity()?.doubleValue(for: .count()), v.isFinite, v > 0 { d["st"] = v.rounded() }
                if let v = (training.metadata?[HKMetadataKeyElevationAscended] as? HKQuantity)?.doubleValue(for: .meter()), v.isFinite, v >= 0 { d["hm"] = v.rounded() }
                // ab 4.2: Beginn und Ende in ms, aktive kcal (für den Kopf wie in Fitness)
                d["t0"] = (training.startDate.timeIntervalSince1970 * 1000).rounded(); d["t1"] = (training.endDate.timeIntervalSince1970 * 1000).rounded()
                if let v = training.statistics(for: self.kalorien)?.sumQuantity()?.doubleValue(for: .kilocalorie()), v.isFinite, v > 0 { d["ka"] = v.rounded() }
                sperre.lock(); aus[id] = d; sperre.unlock()   // die Antworten früherer Trainings können schon laufen
                if self.route {
                    // ab 4.2: Strecke (GPS) als rt, dazu rv = 1, damit die Web-App weiß, dass danach gefragt wurde (auch wenn der Lauf keine hat: dann rt leer).
                    // Lehnt Health ab, fehlt rv: Die Web-App fragt später wieder.
                    gruppe.enter()
                    self.streckeVon(training) { rt in
                        sperre.lock(); if let rt = rt { aus[id]?["rt"] = rt; aus[id]?["rv"] = 1 }; sperre.unlock()
                        // Ort des Starts (Stadt oder Stadtteil) wie im Kopf in Fitness; ohne Antwort fehlt er einfach
                        guard let p = rt?.first else { return gruppe.leave() }
                        CLGeocoder().reverseGeocodeLocation(CLLocation(latitude: p[0], longitude: p[1])) { orte, _ in
                            if let o = orte?.first, let name = o.locality ?? o.subLocality ?? o.name { sperre.lock(); aus[id]?["ort"] = String(name.prefix(40)); sperre.unlock() }
                            gruppe.leave()
                        }
                    }
                }
                gruppe.enter()
                self.abschnitte(training, self.strecke, .meter(), summe: true) { werte in
                    sperre.lock(); if let werte = werte { aus[id]?["sp"] = werte } else { aus[id] = nil }; sperre.unlock()
                    gruppe.leave()
                }
                gruppe.enter()
                self.abschnitte(training, self.puls, self.proMinute, summe: false) { werte in
                    sperre.lock(); if let werte = werte { aus[id]?["pu"] = werte } else { aus[id] = nil }; sperre.unlock()
                    gruppe.leave()
                }
            }
            gruppe.notify(queue: .main) { fertig(Array(aus.values)) }
        }
        lager.execute(abfrage)
    }

    /// Strecke zu einer Kennung (für die Karte älterer Läufe, deren Strecke die Web-App nicht mehr speichert); nil ohne Erlaubnis oder ohne Training
    func streckeFuer(_ kennung: String, _ fertig: @escaping ([[Double]]?) -> Void) {
        guard route, let uuid = UUID(uuidString: kennung) else { return fertig(nil) }
        lager.execute(HKSampleQuery(sampleType: HKObjectType.workoutType(), predicate: HKQuery.predicateForObject(with: uuid), limit: 1, sortDescriptors: nil) { _, proben, _ in
            guard let training = proben?.first as? HKWorkout else { return fertig(nil) }
            self.streckeVon(training, fertig)
        })
    }

    /// Strecke eines Trainings (ab 4.2): GPS-Punkte der Uhr, vereinfacht (siehe vereinfacht). Leer, wenn das Training keine hat; nil, wenn Health ablehnt.
    private func streckeVon(_ training: HKWorkout, _ fertig: @escaping ([[Double]]?) -> Void) {
        let abfrage = HKSampleQuery(sampleType: streckeGPS, predicate: HKQuery.predicateForObjects(from: training), limit: HKObjectQueryNoLimit,
                                    sortDescriptors: [NSSortDescriptor(key: HKSampleSortIdentifierStartDate, ascending: true)]) { _, proben, fehler in
            let routen = (proben ?? []).compactMap { $0 as? HKWorkoutRoute }
            if routen.isEmpty { return fertig(fehler == nil ? [] : nil) }
            var orte: [CLLocation] = [], offen = routen.count, kaputt = false, gemeldet = false
            let sperre = NSLock()
            // Zeitgrenze (Prüfer 19.12.): meldet Health nach 20 s kein Ende, gilt die Strecke als nicht geliefert (nil: die Web-App fragt später wieder), damit laufDetails antwortet
            DispatchQueue.global().asyncAfter(deadline: .now() + 20) {
                sperre.lock(); let schon = gemeldet; gemeldet = true; sperre.unlock()
                if !schon { fertig(nil) }
            }
            for r in routen {
                // Health liefert die Punkte in Paketen; zuletzt mit fertig = true (oder einem Fehler)
                self.lager.execute(HKWorkoutRouteQuery(route: r) { _, neu, ende, f in
                    sperre.lock()
                    orte += neu ?? []
                    if f != nil { kaputt = true }
                    if ende || f != nil { offen -= 1 }
                    let alle = offen == 0 && !gemeldet
                    if alle { gemeldet = true }
                    sperre.unlock()
                    if alle { fertig(kaputt ? nil : Gesundheit.vereinfacht(orte.sorted { $0.timestamp < $1.timestamp }, beginn: training.startDate)) }
                })
            }
        }
        lager.execute(abfrage)
    }

    /// Reine Rechnung: GPS-Punkte → höchstens 300 Punkte [Breite, Länge, Sekunde ab Beginn, Höhe in m]. Ungenaue Punkte (über 50 m) fallen weg, dann Douglas-Peucker:
    /// Erst bei 3 m Abweichung, so lange um die Hälfte gröber, bis es passt. Breite und Länge auf fünf Stellen (rund 1 m), die Höhe ganz; ohne gültige Höhe die letzte gültige.
    static func vereinfacht(_ orte: [CLLocation], beginn: Date) -> [[Double]] {
        let gut = orte.filter { $0.horizontalAccuracy >= 0 && $0.horizontalAccuracy <= 50 }
        guard gut.count >= 2 else { return [] }
        let b0 = gut[0].coordinate.latitude * .pi / 180, mx = 111_320 * cos(b0), my = 110_540.0
        let xy = gut.map { ($0.coordinate.longitude * mx, $0.coordinate.latitude * my) }
        func abstand(_ p: (Double, Double), _ a: (Double, Double), _ b: (Double, Double)) -> Double {
            let dx = b.0 - a.0, dy = b.1 - a.1, l = dx * dx + dy * dy
            if l == 0 { return hypot(p.0 - a.0, p.1 - a.1) }
            let t = max(0, min(1, ((p.0 - a.0) * dx + (p.1 - a.1) * dy) / l))
            return hypot(p.0 - a.0 - t * dx, p.1 - a.1 - t * dy)
        }
        func behalten(_ grenze: Double) -> [Int] {
            var drin = [Bool](repeating: false, count: xy.count); drin[0] = true; drin[xy.count - 1] = true
            var stapel = [(0, xy.count - 1)]
            while let teil = stapel.popLast() {
                let (a, b) = teil
                guard b > a + 1 else { continue }
                var weit = 0.0, wo = a
                for i in (a + 1)..<b { let d = abstand(xy[i], xy[a], xy[b]); if d > weit { weit = d; wo = i } }
                if weit > grenze { drin[wo] = true; stapel.append((a, wo)); stapel.append((wo, b)) }
            }
            return drin.indices.filter { drin[$0] }
        }
        var grenze = 3.0, wahl = behalten(grenze)
        while wahl.count > 300 { grenze *= 1.5; wahl = behalten(grenze) }
        var hoehe = gut.first(where: { $0.verticalAccuracy >= 0 })?.altitude ?? 0
        return wahl.map { i in
            let o = gut[i]
            if o.verticalAccuracy >= 0 { hoehe = o.altitude }
            return [(o.coordinate.latitude * 1e5).rounded() / 1e5, (o.coordinate.longitude * 1e5).rounded() / 1e5, max(0, o.timestamp.timeIntervalSince(beginn)).rounded(), hoehe.rounded()]
        }
    }

    /// Für die Klappzeile „Form“ und die Zonen: VO2max der letzten 365 Tage (je Tag der letzte Wert) und der Ruhepuls im Mittel der letzten 7 Tage: { vo: [[Tag, Wert]], rp };
    /// ab 3.5 dazu kp: Schlaf, HRV und Ruhepuls je Tag (siehe koerper), für den Server
    func form(_ fertig: @escaping ([String: Any]) -> Void) {
        guard zustand == "an", let jahr = Calendar.current.date(byAdding: .day, value: -365, to: Date()), let woche = Calendar.current.date(byAdding: .day, value: -7, to: Date()) else { return fertig([:]) }
        var aus: [String: Any] = [:]
        let gruppe = DispatchGroup(), sperre = NSLock()
        gruppe.enter()
        lager.execute(HKSampleQuery(sampleType: vo2max, predicate: HKQuery.predicateForSamples(withStart: jahr, end: nil, options: []), limit: 2000,
                                    sortDescriptors: [NSSortDescriptor(key: HKSampleSortIdentifierStartDate, ascending: true)]) { _, proben, _ in
            var jeTag: [String: Double] = [:]
            for probe in (proben ?? []).compactMap({ $0 as? HKQuantitySample }) {
                let v = probe.quantity.doubleValue(for: HKUnit(from: "ml/kg*min"))
                if v.isFinite, v >= 10, v <= 100 { jeTag[Ablage.tag(probe.startDate)] = (v * 10).rounded() / 10 }
            }
            let liste: [[Any]] = jeTag.keys.sorted().map { [$0, jeTag[$0] ?? 0] }
            sperre.lock(); if !liste.isEmpty { aus["vo"] = liste }; sperre.unlock()
            gruppe.leave()
        })
        gruppe.enter()
        lager.execute(HKStatisticsQuery(quantityType: ruhepuls, quantitySamplePredicate: HKQuery.predicateForSamples(withStart: woche, end: nil, options: []), options: .discreteAverage) { _, stat, _ in
            if let v = stat?.averageQuantity()?.doubleValue(for: self.proMinute), v.isFinite, v >= 25, v <= 120 { sperre.lock(); aus["rp"] = v.rounded(); sperre.unlock() }
            gruppe.leave()
        })
        /* Schlaf, HRV und Ruhepuls je Tag (ab 3.5, für den Server): beim ersten Mal das ganze Jahr, danach die letzten 14 Tage. Lehnt Health ab, fehlt kp ganz. */
        let voll = UserDefaults.standard.bool(forKey: koerperVoll)
        gruppe.enter()
        koerper(tage: voll ? 14 : 366) { liste in
            if let liste {
                sperre.lock(); aus["kp"] = liste; sperre.unlock()
                // Erst gemerkt, wenn etwas kam: Erlaubt er Schlaf und HRV später, kommt dann noch das ganze Jahr (Prüf-Agent 9.12.)
                if !voll && !liste.isEmpty { UserDefaults.standard.set(true, forKey: self.koerperVoll) }
            }
            gruppe.leave()
        }
        gruppe.notify(queue: .main) { fertig(aus) }
    }

    // MARK: Körper je Tag (ab 3.5)

    /// Schlaf in Minuten aus Zeitspannen (Beginn, Ende): Überlappendes zählt einmal (Uhr und iPhone oder eine zweite App schreiben dieselbe Nacht).
    static func schlafMinuten(_ spannen: [(Date, Date)]) -> Double {
        var summe = 0.0, bis = Date.distantPast
        for (a, b) in spannen.sorted(by: { $0.0 < $1.0 }) where b > a {
            let von = max(a, bis)
            if b > von { summe += b.timeIntervalSince(von); bis = b }
        }
        return summe / 60
    }

    /// Selbsttest: 22:00–23:30, 23:00–6:00 und 6:30–7:00 sind 510 Minuten (die Überlappung zählt einmal), eine Spanne ohne Länge zählt nicht
    static func schlafPruefung() -> String {
        let t0 = Date(timeIntervalSince1970: 1_800_000_000), h = { (x: Double) in t0.addingTimeInterval(x * 3600) }
        return String(Int(schlafMinuten([(h(1), h(8)), (h(0), h(1.5)), (h(8.5), h(9)), (h(9), h(9)), (h(-1), h(-2))])))
    }

    /// Je Tag der letzten `tage` Tage (mit heute): { d, sl Schlaf in Minuten, hv HRV in ms (SDNN, Mittel des Tages), rp Ruhepuls }; nur Tage mit mindestens einem Wert.
    /// Ab 3.8 dazu die Nacht (siehe nachtwerte): na, nb Beginn und Ende des Hauptschlafs in ms, nv, nh, no, nr, nt.
    /// Schlaf gehört zu dem Tag, an dem er endet; was nach 18 Uhr endet, zählt zum nächsten Tag (die Nacht beginnt am Abend davor).
    /// nil, wenn Health eine Abfrage ablehnt (z. B. bei gesperrtem iPhone in der Hintergrund-Aktualisierung).
    func koerper(tage: Int, _ fertig: @escaping ([[String: Any]]?) -> Void) {
        let kal = Calendar.current
        guard zustand == "an", let erster = kal.date(byAdding: .day, value: -(tage - 1), to: kal.startOfDay(for: Date())),
              let abend = kal.date(byAdding: .hour, value: -6, to: erster) else { return fertig(nil) }
        final class Sammlung { var werte: [String: [String: Double]] = [:], naechte: [String: (Date, Date)] = [:], phasen: [String: [Double]] = [:], stuecke: [String: [Double]] = [:], abgelehnt = false }   // Antworten kommen auf beliebigen Reihen: nur unter der Sperre
        let s = Sammlung(), gruppe = DispatchGroup(), sperre = NSLock()
        let setze = { (tag: String, k: String, v: Double) in sperre.lock(); s.werte[tag, default: [:]][k] = v; sperre.unlock() }
        let nein = { sperre.lock(); s.abgelehnt = true; sperre.unlock() }
        gruppe.enter()
        lager.execute(HKSampleQuery(sampleType: schlaf, predicate: HKQuery.predicateForSamples(withStart: abend, end: nil, options: []), limit: HKObjectQueryNoLimit,
                                    sortDescriptors: [NSSortDescriptor(key: HKSampleSortIdentifierStartDate, ascending: true)]) { _, proben, fehler in
            if fehler != nil && proben == nil { nein(); return gruppe.leave() }
            let schlafend = Set(HKCategoryValueSleepAnalysis.allAsleepValues.map { $0.rawValue })
            var jeTag: [String: [(Date, Date)]] = [:], alleJeTag: [String: [(Date, Date, Int, String)]] = [:]
            for p in (proben ?? []).compactMap({ $0 as? HKCategorySample }) {
                let tag = Ablage.tag(p.endDate.addingTimeInterval(6 * 3600))
                alleJeTag[tag, default: []].append((p.startDate, p.endDate, p.value, p.sourceRevision.source.bundleIdentifier))   // ab 3.8: mit Wach und Quelle, für die Phasen
                if schlafend.contains(p.value) { jeTag[tag, default: []].append((p.startDate, p.endDate)) }
            }
            for (tag, spannen) in jeTag {
                let m = Gesundheit.schlafMinuten(spannen); if m >= 1 { setze(tag, "sl", m.rounded()) }
                if let n = Gesundheit.hauptschlaf(spannen), n.1.timeIntervalSince(n.0) >= 3600 {   // ab 3.8: unter einer Stunde keine Nacht
                    let teile = Gesundheit.phasen(alleJeTag[tag] ?? [], n)
                    sperre.lock(); s.naechte[tag] = n; if !teile.isEmpty { s.phasen[tag] = Gesundheit.phasenMinuten(teile); s.stuecke[tag] = Gesundheit.stuecke(teile) }; sperre.unlock()
                }
            }
            gruppe.leave()
        })
        let reihen: [(HKQuantityType, HKUnit, String)] = [(hrv, .secondUnit(with: .milli), "hv"), (ruhepuls, proMinute, "rp")]
        for (art, einheit, schluessel) in reihen {
            gruppe.enter()
            let abfrage = HKStatisticsCollectionQuery(quantityType: art, quantitySamplePredicate: HKQuery.predicateForSamples(withStart: erster, end: nil, options: []),
                                                      options: .discreteAverage, anchorDate: erster, intervalComponents: DateComponents(day: 1))
            abfrage.initialResultsHandler = { _, ergebnis, _ in
                guard let ergebnis else { nein(); return gruppe.leave() }
                ergebnis.enumerateStatistics(from: erster, to: Date()) { stat, _ in
                    if let v = stat.averageQuantity()?.doubleValue(for: einheit), v.isFinite, v > 0 { setze(Ablage.tag(stat.startDate), schluessel, (v * 10).rounded() / 10) }
                }
                gruppe.leave()
            }
            lager.execute(abfrage)
        }
        /* Ab 3.9: Schritte (sc) und Trainingsminuten (ex) je Tag als Summe, wie die Health-App sie zeigt: Health zählt Uhr und iPhone nicht doppelt (Vorrang der Quellen).
           Fehlt die Erlaubnis oder scheitert die Abfrage, fehlen nur diese Werte; Schlaf und Puls kommen trotzdem. */
        for (art, einheit, schluessel) in [(schritte, HKUnit.count(), "sc"), (bewegung, HKUnit.minute(), "ex"), (kalorien, HKUnit.kilocalorie(), "ka"), (ruheEnergie, HKUnit.kilocalorie(), "kb")] {   // ka, kb ab 4.2
            gruppe.enter()
            let abfrage = HKStatisticsCollectionQuery(quantityType: art, quantitySamplePredicate: HKQuery.predicateForSamples(withStart: erster, end: nil, options: []),
                                                      options: .cumulativeSum, anchorDate: erster, intervalComponents: DateComponents(day: 1))
            abfrage.initialResultsHandler = { _, ergebnis, _ in
                ergebnis?.enumerateStatistics(from: erster, to: Date()) { stat, _ in
                    if let v = stat.sumQuantity()?.doubleValue(for: einheit), v.isFinite, v > 0 { setze(Ablage.tag(stat.startDate), schluessel, v.rounded()) }
                }
                gruppe.leave()
            }
            lager.execute(abfrage)
        }
        /* Ab 4.2 (Auftrag 19.12.: Belastung und Herzfrequenzabfall wie Bevel): je Tag der letzten 60 Tage aus dem Puls, als Schnitt je Minute (HKStatisticsCollectionQuery):
           Die Series 12 misst alle 5 Sekunden, 60 Tage einzeln wären bis zu einer Million Messungen (Prüfer 19.12.); je Minute sind es höchstens 86 400 Werte.
           ht Tagespuls = Median der Viertelstunden-Schnitte zwischen 9 und 21 Uhr (ab 8 Viertelstunden): Training (dichte, hohe Werte) verschiebt den Median kaum.
           hh Minuten je Pulsstufe (5er-Stufen ab 40, Stelle i = 40 + 5 i bis 39 = 235+): jede Minute mit Messung zählt eine Minute. Daraus rechnet die Web-App die Belastung
              (TRIMP nach Banister) mit Ruhe- und Maximalpuls, ohne neue Installation änderbar. */
        let pulsAb = max(erster, kal.date(byAdding: .day, value: -59, to: kal.startOfDay(for: Date())) ?? erster)
        final class Puls { var hh: [String: [Double]] = [:] }
        let pu = Puls()
        gruppe.enter()
        let minuten = HKStatisticsCollectionQuery(quantityType: puls, quantitySamplePredicate: HKQuery.predicateForSamples(withStart: pulsAb, end: nil, options: []),
                                                  options: .discreteAverage, anchorDate: pulsAb, intervalComponents: DateComponents(minute: 1))
        minuten.initialResultsHandler = { _, ergebnis, _ in
            var viertel: [String: [Int: (Double, Int)]] = [:], hh: [String: [Double]] = [:], tagBeginn = Date.distantPast, tagEnde = Date.distantPast, tag = ""
            ergebnis?.enumerateStatistics(from: pulsAb, to: Date()) { st, _ in
                guard let v = st.averageQuantity()?.doubleValue(for: self.proMinute), v.isFinite, v >= 25, v <= 240 else { return }
                let t = st.startDate
                if t >= tagEnde || t < tagBeginn { tagBeginn = kal.startOfDay(for: t); tagEnde = kal.date(byAdding: .day, value: 1, to: tagBeginn) ?? t.addingTimeInterval(86400); tag = Ablage.tag(t) }   // Tag nur beim Wechsel neu
                let sek = Int(t.timeIntervalSince(tagBeginn)), h = sek / 3600
                let stufe = min(39, max(0, Int((v - 40) / 5)))
                var l = hh[tag] ?? Array(repeating: 0, count: 40); l[stufe] += 1; hh[tag] = l
                if h >= 9 && h < 21 { let q = sek / 900, a = viertel[tag, default: [:]][q] ?? (0, 0); viertel[tag, default: [:]][q] = (a.0 + v, a.1 + 1) }
            }
            for (tag, v) in viertel {
                let w = v.values.map { $0.0 / Double($0.1) }.sorted(); guard w.count >= 8 else { continue }
                let med = w.count % 2 == 1 ? w[w.count / 2] : (w[w.count / 2 - 1] + w[w.count / 2]) / 2
                setze(tag, "ht", (med * 10).rounded() / 10)
            }
            sperre.lock(); for (tag, l) in hh { var z = l; while let x = z.last, x < 0.5 { z.removeLast() }; pu.hh[tag] = z }; sperre.unlock()
            gruppe.leave()
        }
        lager.execute(minuten)
        gruppe.notify(queue: .main) {
            if s.abgelehnt { return fertig(nil) }
            let erste = Ablage.tag(erster), naechte = s.naechte.filter { $0.key >= erste }
            /* Ab 3.8: die Werte im Hauptschlaf je Nacht (eine Abfrage lehnt Health hier nicht ab, sonst wäre sie schon oben gescheitert; fehlt eine Art, fehlt nur ihr Wert) */
            self.nachtwerte(naechte) { nacht in
                var werte = s.werte
                for (tag, n) in naechte { werte[tag, default: [:]]["na"] = (n.0.timeIntervalSince1970 * 1000).rounded(); werte[tag, default: [:]]["nb"] = (n.1.timeIntervalSince1970 * 1000).rounded() }
                for (tag, m) in s.phasen where naechte[tag] != nil { for (i, k) in ["pw", "pr", "pk", "pt"].enumerated() { werte[tag, default: [:]][k] = m[i] } }   // Minuten je Phase: wach, REM, Kern, Tief
                for (tag, m) in s.stuecke where naechte[tag] != nil { werte[tag, default: [:]]["wz"] = m[0]; werte[tag, default: [:]]["lt"] = m[1] }   // ab 4.1: wie oft wach, längstes Tief am Stück
                for (tag, w) in nacht { for (k, v) in w { werte[tag, default: [:]][k] = v } }
                for tag in pu.hh.keys where werte[tag] == nil { werte[tag] = [:] }
                fertig(werte.keys.filter { $0 >= erste }.sorted().map { tag -> [String: Any] in var t: [String: Any] = ["d": tag]; for (k, v) in werte[tag] ?? [:] { t[k] = v }; if let h = pu.hh[tag], !h.isEmpty { t["hh"] = h }; return t })
            }
        }
    }

    // MARK: Nacht (ab 3.8)

    /// Hauptschlaf aus den Spannen eines Tages: Spannen mit höchstens 90 Minuten Abstand gehören zu einem Block (kurz wach in der Nacht); es zählt der längste Block,
    /// ein Mittagsschlaf, der zum selben Tag zählt, also nicht. nil ohne Spanne.
    static func hauptschlaf(_ spannen: [(Date, Date)]) -> (Date, Date)? {
        var bloecke: [(Date, Date)] = []
        for (a, b) in spannen.sorted(by: { $0.0 < $1.0 }) where b > a {
            if let l = bloecke.last, a.timeIntervalSince(l.1) <= 90 * 60 { bloecke[bloecke.count - 1].1 = max(l.1, b) } else { bloecke.append((a, b)) }
        }
        return bloecke.max { $0.1.timeIntervalSince($0.0) < $1.1.timeIntervalSince($1.0) }
    }

    /// Die Nacht (Tag), in deren Hauptschlaf ein Zeitpunkt fällt; liste nach Beginn sortiert, die Nächte überlappen nicht (halbierende Suche, ein Jahr hat Zehntausende Messungen)
    static func nachtVon(_ zeit: Date, _ liste: [(String, Date, Date)]) -> String? {
        var lo = 0, hi = liste.count - 1
        while lo <= hi {
            let mid = (lo + hi) / 2, n = liste[mid]
            if zeit < n.1 { hi = mid - 1 } else if zeit > n.2 { lo = mid + 1 } else { return n.0 }
        }
        return nil
    }

    /// Schlafphasen im Hauptschlaf (ab 3.8): Stücke (Beginn, Ende, Phase 0 wach, 1 REM, 2 Kern, 3 Tief), auf den Block beschnitten, nach Beginn sortiert, ohne Überlappung.
    /// Nur aus der Quelle mit den meisten Phasen (die Uhr): iPhone oder eine zweite App schreiben dieselbe Nacht oft ohne Phasen oder anders, das zählte sonst doppelt.
    /// Leer, wenn keine Quelle Phasen hat (nur „geschlafen“).
    static func phasen(_ proben: [(Date, Date, Int, String)], _ block: (Date, Date)) -> [(Date, Date, Int)] {
        let stufe: [Int: Int] = [HKCategoryValueSleepAnalysis.awake.rawValue: 0, HKCategoryValueSleepAnalysis.asleepREM.rawValue: 1,
                                 HKCategoryValueSleepAnalysis.asleepCore.rawValue: 2, HKCategoryValueSleepAnalysis.asleepDeep.rawValue: 3]
        let drin = proben.compactMap { p -> (Date, Date, Int, String)? in
            let a = max(p.0, block.0), b = min(p.1, block.1)
            guard b > a, let st = stufe[p.2] else { return nil }
            return (a, b, st, p.3)
        }
        var jeQuelle: [String: Double] = [:]
        for p in drin where p.2 > 0 { jeQuelle[p.3, default: 0] += p.1.timeIntervalSince(p.0) }
        guard let quelle = jeQuelle.max(by: { $0.value < $1.value || ($0.value == $1.value && $0.key > $1.key) })?.key else { return [] }
        var aus: [(Date, Date, Int)] = [], ende = Date.distantPast
        for p in drin.filter({ $0.3 == quelle }).sorted(by: { $0.0 < $1.0 }) {
            let a = max(p.0, ende); guard p.1 > a else { continue }
            if let l = aus.last, l.2 == p.2, a.timeIntervalSince(l.1) < 1 { aus[aus.count - 1].1 = p.1 } else { aus.append((a, p.1, p.2)) }
            ende = p.1
        }
        return aus
    }

    /// Minuten je Phase [wach, REM, Kern, Tief], gerundet
    static func phasenMinuten(_ teile: [(Date, Date, Int)]) -> [Double] {
        var m = [0.0, 0, 0, 0]
        for t in teile { m[t.2] += t.1.timeIntervalSince(t.0) / 60 }
        return m.map { $0.rounded() }
    }

    /// Ab 4.1: [wie oft wach, längstes Tief am Stück in Minuten] wie in der Web-App (slStuecke): gleiche Phasen mit weniger als einer Minute Lücke sind ein Stück;
    /// wach zählt nur zwischen Schlaf, nicht am Anfang oder Ende der Nacht.
    static func stuecke(_ teile: [(Date, Date, Int)]) -> [Double] {
        var z: [(Date, Date, Int)] = []
        for t in teile { if let l = z.last, l.2 == t.2, t.0.timeIntervalSince(l.1) < 60 { z[z.count - 1].1 = t.1 } else { z.append(t) } }
        let wach = z.enumerated().filter { $0.element.2 == 0 && $0.offset > 0 && $0.offset < z.count - 1 }.count
        let tief = z.filter { $0.2 == 3 }.map { $0.1.timeIntervalSince($0.0) / 60 }.max() ?? 0
        return [Double(wach), tief.rounded()]
    }

    /// Selbsttest der Phasen: Uhr Kern 23:00–0:30, Tief 0:30–1:30, wach 1:30–1:40, REM 1:40–2:40 und 2:30–2:50 (überlappt, am Block beschnitten); das iPhone schreibt 23:00–3:00 ohne Phasen
    /// (andere Quelle, zählt nicht). Block 23:00–2:40: wach 10, REM 60, Kern 90, Tief 60, vier Stücke (die zwei REM werden eins).
    static func phasenPruefung() -> String {
        let t0 = Date(timeIntervalSince1970: 1_800_000_000), h = { (x: Double) in t0.addingTimeInterval(x * 3600) }
        let A = HKCategoryValueSleepAnalysis.self
        let proben: [(Date, Date, Int, String)] = [(h(-1), h(0.5), A.asleepCore.rawValue, "uhr"), (h(0.5), h(1.5), A.asleepDeep.rawValue, "uhr"), (h(1.5), h(1.5 + 1.0 / 6), A.awake.rawValue, "uhr"),
                                                   (h(1.5 + 1.0 / 6), h(2 + 2.0 / 3), A.asleepREM.rawValue, "uhr"), (h(2.5), h(2 + 5.0 / 6), A.asleepREM.rawValue, "uhr"),
                                                   (h(-1), h(3), A.asleepUnspecified.rawValue, "iphone")]
        let teile = phasen(proben, (h(-1), h(2 + 2.0 / 3)))
        return phasenMinuten(teile).map { String(Int($0)) }.joined(separator: "|") + "|" + String(teile.count)
    }

    /// Selbsttest der Stücke (ab 4.1): Tief 0:00–0:40, 30 s Lücke, Tief bis 1:10 (ein Stück, 70 min), wach 1:10–1:20, Kern, wach 2:00–2:05, Tief 2:05–2:35, wach am Ende 2:35–2:45
    /// (zählt nicht): zweimal wach, längstes Tief 70 Minuten
    static func stueckePruefung() -> String {
        let t0 = Date(timeIntervalSince1970: 1_800_000_000), m = { (x: Double) in t0.addingTimeInterval(x * 60) }
        let teile: [(Date, Date, Int)] = [(m(0), m(40), 3), (m(40.5), m(70), 3), (m(70), m(80), 0), (m(80), m(120), 2), (m(120), m(125), 0), (m(125), m(155), 3), (m(155), m(165), 0)]
        return stuecke(teile).map { String(Int($0)) }.joined(separator: "|")
    }

    /// Selbsttest: 22:00–23:30 und 23:45–6:00 sind ein Block (15 Minuten wach), der Mittagsschlaf 13:00–13:40 zählt nicht: 480 Minuten;
    /// 3:00 liegt in dieser Nacht, 13:20 in keiner
    static func nachtPruefung() -> String {
        let t0 = Date(timeIntervalSince1970: 1_800_000_000), h = { (x: Double) in t0.addingTimeInterval(x * 3600) }
        guard let n = hauptschlaf([(h(13), h(13 + 2.0 / 3)), (h(-2), h(-0.5)), (h(-0.25), h(6))]) else { return "keine" }
        let liste = [("a", n.0, n.1)]
        return String(Int(n.1.timeIntervalSince(n.0) / 60)) + "|" + (nachtVon(h(3), liste) ?? "-") + "|" + (nachtVon(h(13.33), liste) ?? "-")
    }

    /// Werte im Hauptschlaf je Nacht: nv HRV (SDNN, Mittel), no SpO2 in %, nr Atemzüge pro Minute, nh Ø Puls im Schlaf, nt Handgelenktemperatur in °C (ein Wert je Nacht;
    /// was Health liefert, rechnet die Web-App gegen den eigenen Schnitt). Je Art eine Abfrage über alle Nächte, nur der Puls je Nacht als Statistik (zu viele Messungen für eine Liste).
    func nachtwerte(_ naechte: [String: (Date, Date)], _ fertig: @escaping ([String: [String: Double]]) -> Void) {
        guard zustand == "an", let beginn = naechte.values.map({ $0.0 }).min() else { return fertig([:]) }
        final class Sammlung { var werte: [String: [String: Double]] = [:] }
        let s = Sammlung(), gruppe = DispatchGroup(), sperre = NSLock()
        let setze = { (tag: String, k: String, v: Double) in sperre.lock(); s.werte[tag, default: [:]][k] = v; sperre.unlock() }
        let liste = naechte.map { ($0.key, $0.value.0, $0.value.1) }.sorted { $0.1 < $1.1 }
        let seit = HKQuery.predicateForSamples(withStart: beginn, end: nil, options: [])
        var reihen: [(HKQuantityType, HKUnit, String, Double, ClosedRange<Double>)] = [
            (hrv, .secondUnit(with: .milli), "nv", 1, 1...400), (sauerstoff, .percent(), "no", 100, 70...100), (atem, proMinute, "nr", 1, 4...40)]
        if let r = rmssd { reihen.append((r, .secondUnit(with: .milli), "nz", 1, 1...400)) }   // nz: HRV als RMSSD (iOS 27)
        for (art, einheit, k, faktor, bereich) in reihen {
            gruppe.enter()
            lager.execute(HKSampleQuery(sampleType: art, predicate: seit, limit: HKObjectQueryNoLimit, sortDescriptors: nil) { _, proben, _ in
                var summe: [String: (Double, Int)] = [:]
                for p in (proben ?? []).compactMap({ $0 as? HKQuantitySample }) {
                    let v = p.quantity.doubleValue(for: einheit) * faktor
                    guard v.isFinite, bereich.contains(v), let tag = Gesundheit.nachtVon(p.startDate, liste) else { continue }
                    let alt = summe[tag] ?? (0, 0)
                    summe[tag] = (alt.0 + v, alt.1 + 1)
                }
                for (tag, w) in summe where w.1 > 0 { setze(tag, k, (w.0 / Double(w.1) * 10).rounded() / 10) }
                gruppe.leave()
            })
        }
        gruppe.enter()
        lager.execute(HKSampleQuery(sampleType: temperatur, predicate: seit, limit: HKObjectQueryNoLimit, sortDescriptors: nil) { _, proben, _ in
            for p in (proben ?? []).compactMap({ $0 as? HKQuantitySample }) {
                let v = p.quantity.doubleValue(for: .degreeCelsius())
                guard v.isFinite, v >= -5, v <= 45 else { continue }
                let mitte = p.startDate.addingTimeInterval(p.endDate.timeIntervalSince(p.startDate) / 2)
                if let tag = Gesundheit.nachtVon(mitte, liste) ?? (naechte[Ablage.tag(p.endDate.addingTimeInterval(6 * 3600))] != nil ? Ablage.tag(p.endDate.addingTimeInterval(6 * 3600)) : nil) {
                    setze(tag, "nt", (v * 100).rounded() / 100)
                }
            }
            gruppe.leave()
        })
        for (tag, a, b) in liste {
            gruppe.enter()
            lager.execute(HKStatisticsQuery(quantityType: puls, quantitySamplePredicate: HKQuery.predicateForSamples(withStart: a, end: b, options: []), options: .discreteAverage) { _, stat, _ in
                if let v = stat?.averageQuantity()?.doubleValue(for: self.proMinute), v.isFinite, v >= 25, v <= 150 { setze(tag, "nh", (v * 10).rounded() / 10) }
                gruppe.leave()
            })
        }
        gruppe.notify(queue: .main) { fertig(s.werte) }
    }

    /// Kurven einer Nacht (Nachricht nacht): alle Messungen zwischen a und b (ms) für Puls (hr), HRV (hv), SpO2 in % (o2) und Atemfrequenz (rr) als [[ms, Wert]].
    /// Die Web-App fragt erst, wenn er eine Nacht öffnet; gespeichert wird nichts, Health hält die Messungen.
    func nachtKurve(von a: Double, bis b: Double, _ fertig: @escaping ([String: Any]) -> Void) {
        guard zustand == "an", a.isFinite, b.isFinite, b > a, b - a <= 16 * 3600 * 1000 else { return fertig([:]) }
        let fenster = HKQuery.predicateForSamples(withStart: Date(timeIntervalSince1970: a / 1000), end: Date(timeIntervalSince1970: b / 1000), options: [])
        /* Puls bis 12000 Messungen: Die Series 12 misst alle 5 Sekunden (sein Wort 9.12.), 8 Stunden sind 5760, die längste Nacht (16 h) 11520; die Web-App fasst sie zum Zeichnen zusammen.
           HRV misst sie alle 5 Minuten: rund 100 je Nacht, eine echte Kurve */
        var reihen: [(HKQuantityType, HKUnit, String, Double, Int)] = [(puls, proMinute, "hr", 1, 12000), (hrv, .secondUnit(with: .milli), "hv", 1, 3000), (sauerstoff, .percent(), "o2", 100, 3000), (atem, proMinute, "rr", 1, 3000)]
        if let r = rmssd { reihen.append((r, .secondUnit(with: .milli), "hz", 1, 3000)) }
        reihen.append((schritte, .count(), "st", 1, 3000))   // ab 4.2: Schritte der Spanne (Stressmonitor: Bewegung herausfiltern)
        final class Sammlung { var aus: [String: Any] = [:] }
        let s = Sammlung(), gruppe = DispatchGroup(), sperre = NSLock()
        /* ab 3.8: Schlafphasen der Nacht als ph [[Beginn ms, Ende ms, Phase 0 wach, 1 REM, 2 Kern, 3 Tief]] */
        gruppe.enter()
        lager.execute(HKSampleQuery(sampleType: schlaf, predicate: fenster, limit: 2000, sortDescriptors: [NSSortDescriptor(key: HKSampleSortIdentifierStartDate, ascending: true)]) { _, proben, _ in
            let alle = (proben ?? []).compactMap { $0 as? HKCategorySample }.map { ($0.startDate, $0.endDate, $0.value, $0.sourceRevision.source.bundleIdentifier) }
            let teile = Gesundheit.phasen(alle, (Date(timeIntervalSince1970: a / 1000), Date(timeIntervalSince1970: b / 1000)))
            let ph: [[Double]] = teile.map { [($0.0.timeIntervalSince1970 * 1000).rounded(), ($0.1.timeIntervalSince1970 * 1000).rounded(), Double($0.2)] }
            sperre.lock(); s.aus["ph"] = ph; sperre.unlock()
            gruppe.leave()
        })
        for (art, einheit, k, faktor, grenze) in reihen {
            gruppe.enter()
            lager.execute(HKSampleQuery(sampleType: art, predicate: fenster, limit: grenze, sortDescriptors: [NSSortDescriptor(key: HKSampleSortIdentifierStartDate, ascending: true)]) { _, proben, _ in
                let punkte: [[Double]] = (proben ?? []).compactMap { $0 as? HKQuantitySample }.compactMap { p in
                    let v = p.quantity.doubleValue(for: einheit) * faktor
                    return v.isFinite ? [(p.startDate.timeIntervalSince1970 * 1000).rounded(), (v * 10).rounded() / 10] : nil
                }
                sperre.lock(); s.aus[k] = punkte; sperre.unlock()
                gruppe.leave()
            })
        }
        gruppe.notify(queue: .main) { fertig(s.aus) }
    }

    // MARK: Hintergrund

    /// Meldet sich, sobald Health ein neues Training hat (auch von der Uhr, während die App zu ist). Muss bei jedem Start der App neu gesetzt werden,
    /// so verlangt es Apple, deshalb aus application(_:didFinishLaunchingWithOptions:).
    func beobachten() {
        guard zustand == "an", !beobachtet else { return }
        beobachtet = true
        let art = HKObjectType.workoutType()
        lager.execute(HKObserverQuery(sampleType: art, predicate: nil) { [weak self] _, fertig, fehler in
            guard let self = self, fehler == nil else { return fertig() }
            self.neueTrainings(fertig)
        })
        if hintergrund { lager.enableBackgroundDelivery(for: art, frequency: .immediate) { _, _ in } }
    }

    /// Neue Trainings der letzten 12 Stunden vormerken (die Web-App übernimmt sie beim nächsten Öffnen) und nach einem Lauf eine Mitteilung schicken.
    /// Jede Kennung nur einmal; die Mitteilung nur für einen Lauf, der vor höchstens zwei Stunden endete, und nicht, solange die App offen ist (dort fragt die Web-App selbst).
    private func neueTrainings(_ fertig: @escaping () -> Void) {
        guard let seit = Calendar.current.date(byAdding: .hour, value: -12, to: Date()) else { return fertig() }
        trainings(seit: seit) { ergebnis in
            /* Gesperrt oder abgelehnt: trotzdem fertig() melden. Bleibt die Antwort dreimal aus, stellt Health die Meldungen im Hintergrund ganz ein (Prüfung 5.12.); der Lauf kommt beim Öffnen über die 30 Tage */
            guard let liste = ergebnis else { return fertig() }
            self.reihe.async {
                var schon = UserDefaults.standard.stringArray(forKey: self.gemeldet) ?? []
                var neu = false
                for training in liste where !schon.contains(training.uuid.uuidString) {
                    schon.append(training.uuid.uuidString)
                    if training.workoutActivityType == .running {
                        /* Ein Lauf ohne Strecke bleibt weg (Audit 5.12.): Bis 2.6 rutschte er in den Zweig für Gym und ersetzte dort die Werte der Uhr */
                        guard let l = self.lauf(training) else { continue }
                        Ablage.vormerken(["art": "lauf", "lauf": l])
                        neu = true
                        if Date().timeIntervalSince(training.endDate) < 7200 { self.laufMitteilung(l) }
                    } else if let g = self.einheit(training) {
                        Ablage.vormerken(["art": "gym", "gym": g])
                        neu = true
                    }
                }
                UserDefaults.standard.set(Array(schon.suffix(100)), forKey: self.gemeldet)
                if neu { DispatchQueue.main.async { NotificationCenter.default.post(name: Halter.eingangDa, object: nil) } }
                fertig()
            }
        }
    }

    /// „Lauf eingetragen · 8,24 km · 5:12 /km · Puls 148“ mit den Knöpfen „Zone 2“ und „Intervall/Schwelle“ (Mitteilungen.kategorien)
    private func laufMitteilung(_ l: [String: Any]) {
        guard let m = l["m"] as? Double, let s = l["s"] as? Double, let id = l["id"] as? String, m > 0 else { return }
        DispatchQueue.main.async {
            guard UIApplication.shared.applicationState != .active else { return }
            let km = String(format: "%.2f", m / 1000).replacingOccurrences(of: ".", with: ",")
            let tempo = Int((s / (m / 1000)).rounded())
            var teile = [km + " km", String(format: "%d:%02d /km", tempo / 60, tempo % 60)]
            if let p = l["hr"] as? Double { teile.append("Puls \(Int(p.rounded()))") }
            let inhalt = UNMutableNotificationContent()
            inhalt.title = "Lauf eingetragen"
            inhalt.body = teile.joined(separator: " · ") + "\nWelcher Lauf war das?"
            inhalt.categoryIdentifier = Mitteilungen.laufArt
            inhalt.userInfo = ["h": id]
            UNUserNotificationCenter.current().add(UNNotificationRequest(identifier: "lauf-" + id, content: inhalt, trigger: nil))
        }
    }

    // MARK: Gewicht

    /// Gewichte der letzten 90 Tage aus anderen Quellen (nicht aus Track.), je Tag das letzte: [{ id, d, kg }]
    func gewichte(_ fertig: @escaping ([[String: Any]]) -> Void) {
        guard zustand == "an", let seit = Calendar.current.date(byAdding: .day, value: -90, to: Date()) else { return fertig([]) }
        let filter = NSCompoundPredicate(andPredicateWithSubpredicates: [HKQuery.predicateForSamples(withStart: seit, end: nil, options: []),
                                                                         NSCompoundPredicate(notPredicateWithSubpredicate: HKQuery.predicateForObjects(from: HKSource.default()))])
        let abfrage = HKSampleQuery(sampleType: gewicht, predicate: filter, limit: 2000, sortDescriptors: [NSSortDescriptor(key: HKSampleSortIdentifierStartDate, ascending: true)]) { _, proben, _ in
            var jeTag: [String: [String: Any]] = [:]
            for probe in (proben ?? []).compactMap({ $0 as? HKQuantitySample }) {
                let kg = probe.quantity.doubleValue(for: .gramUnit(with: .kilo))
                guard kg.isFinite, kg >= 20, kg <= 400 else { continue }
                let tag = Ablage.tag(probe.startDate)
                jeTag[tag] = ["id": probe.uuid.uuidString, "d": tag, "kg": (kg * 100).rounded() / 100]
            }
            let liste = jeTag.keys.sorted().compactMap { jeTag[$0] }
            DispatchQueue.main.async { fertig(liste) }
        }
        lager.execute(abfrage)
    }

    /// Seine Gewichte aus Track. nach Health (gw im Stand: Tag → kg, die letzten 90 Tage). Geschrieben wird nur, was sich geändert hat;
    /// je Tag ein Eintrag mit fester Kennung (HKMetadataKeySyncIdentifier), so ersetzt eine Änderung den alten, statt einen zweiten anzulegen.
    /// Fehlt ein Tag, den Track. geschrieben hatte und der noch im Zeitraum liegt, wurde er in der App gelöscht: dann auch in Health.
    func gewichteSchreiben(_ gw: [String: Double]) {
        guard zustand == "an", lager.authorizationStatus(for: gewicht) == .sharingAuthorized else { return }
        reihe.async {
            let alt = (UserDefaults.standard.dictionary(forKey: self.geschrieben) as? [String: Double]) ?? [:]
            let grenze = Ablage.tag(Calendar.current.date(byAdding: .day, value: -85, to: Date()) ?? Date())
            let neu = gw.filter { alt[$0.key] != $0.value }
            let weg = alt.keys.filter { gw[$0] == nil && $0 >= grenze }
            guard !neu.isEmpty || !weg.isEmpty else { return }
            let version = Int(Date().timeIntervalSince1970)
            let proben: [HKQuantitySample] = neu.compactMap { tag, kg in
                guard let datum = Ablage.datum(tag), let wann = Calendar.current.date(bySettingHour: 7, minute: 0, second: 0, of: datum) else { return nil }
                return HKQuantitySample(type: self.gewicht, quantity: HKQuantity(unit: .gramUnit(with: .kilo), doubleValue: kg), start: wann, end: wann,
                                        metadata: [HKMetadataKeySyncIdentifier: "track-gewicht-" + tag, HKMetadataKeySyncVersion: version])
            }
            var stand = alt
            let gruppe = DispatchGroup(), sperre = NSLock()   // save und deleteObjects melden sich auf beliebigen Reihen: stand nur unter der Sperre ändern (Audit 5.12.)
            if !proben.isEmpty {
                gruppe.enter()
                self.lager.save(proben) { ok, _ in
                    if ok { sperre.lock(); for (tag, kg) in neu { stand[tag] = kg }; sperre.unlock() }
                    gruppe.leave()
                }
            }
            if !weg.isEmpty {
                gruppe.enter()
                let filter = HKQuery.predicateForObjects(withMetadataKey: HKMetadataKeySyncIdentifier, allowedValues: weg.map { "track-gewicht-" + $0 })
                self.lager.deleteObjects(of: self.gewicht, predicate: filter) { ok, _, _ in
                    if ok { sperre.lock(); for tag in weg { stand[tag] = nil }; sperre.unlock() }
                    gruppe.leave()
                }
            }
            gruppe.wait()
            UserDefaults.standard.set(stand, forKey: self.geschrieben)
        }
    }
}
