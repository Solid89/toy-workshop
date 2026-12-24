import XCTest

/// Plays the app in Apple's simulator with real touches. Pictures go to the folder named in SHOTS.
final class Play: XCTestCase {
    private let app = XCUIApplication()
    private func button(_ name: String) -> XCUIElement { app.webViews.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", name)).firstMatch }
    private func wait(_ name: String, _ seconds: Double = 40) { XCTAssertTrue(button(name).waitForExistence(timeout: seconds), "no button " + name) }
    private func shot(_ name: String) {
        guard let folder = ProcessInfo.processInfo.environment["SHOTS"] else { return }
        let kind = UIDevice.current.userInterfaceIdiom == .pad ? "ipad" : "iphone"
        try? XCUIScreen.main.screenshot().pngRepresentation.write(to: URL(fileURLWithPath: folder).appendingPathComponent(kind + "-" + name + ".png"))
    }

    func testPlay() {
        continueAfterFailure = false
        app.launchArguments = ["-fresh"]
        app.launch()
        wait("Woman", 60); sleep(2); shot("1-who"); button("Woman").tap()
        wait("Play level 1"); sleep(3); shot("2-map"); button("Play level 1").tap()
        wait("Start"); sleep(1); shot("3-welcome"); button("Start").tap(); sleep(1); shot("4-level")
        // the stored solution of level 1, one line a drag: from square to square
        let size = app.windows.firstMatch.frame.size, scale = min(size.width/1024, size.height/1536), high = max(1536, size.height/scale), side = (size.width-1024*scale)/2
        let columns = 6.0, rows = 6.0, s = 116.0, drags: [[Double]] = [[4.5, 4.5, 4.5, 2.5], [2.5, 4.5, 4.5, 4.5], [0.5, 3.5, 2.5, 3.5], [2.5, 3.5, 2.5, 4.5], [2.5, 4.5, 4.5, 4.5], [2.5, 0.5, 1.5, 0.5], [1.5, 0.5, 1.5, 3.5], [1.5, 3.5, -1.5, 3.5], [3.5, 1.5, 0.5, 1.5], [0.5, 1.5, 0.5, 6.5], [4.5, 0.5, 2.5, 0.5], [2.5, 0.5, 2.5, 3.5], [2.5, 3.5, -1.5, 3.5], [5.5, 2.5, 5.5, 1.5], [5.5, 1.5, 3.5, 1.5], [3.5, 1.5, 3.5, 4.5], [3.5, 4.5, 4.5, 4.5], [4.5, 4.5, 4.5, 6.5], [4.5, 2.5, 4.5, 3.5], [4.5, 3.5, -1.5, 3.5]]
        func at(_ c: Double, _ r: Double) -> XCUICoordinate { app.windows.firstMatch.coordinate(withNormalizedOffset: .zero).withOffset(CGVector(dx: side+(512+(c-columns/2)*s)*scale, dy: (843+(r-rows/2)*s+(high-1536)*0.55)*scale)) }
        for (i, d) in drags.enumerated() {
            if [1, 7, 13].contains(i) { button("Freeze timer").tap(); button("Hourglass").tap() }            // the simulator's fingers are slow
            at(d[0], d[1]).press(forDuration: 0.02, thenDragTo: at(d[2], d[3]), withVelocity: 900, thenHoldForDuration: 0.02)
        }
        shot("4-played")
        wait("Next level", 15); sleep(3); shot("5-won"); button("Next level").tap()
        wait("Play level 2", 20); sleep(8); shot("6-map")
        // closed, and the page's own store lost: the app's copy brings her back to level 2
        app.terminate(); app.launchArguments = ["-forget"]; app.launch()
        wait("Play level 2", 60); XCTAssertFalse(button("Woman").exists); button("Settings").tap(); sleep(2); shot("7-settings")
        if UIDevice.current.userInterfaceIdiom == .pad {
            button("Back").tap(); XCUIDevice.shared.orientation = .landscapeLeft; sleep(3); shot("8-sideways-map"); button("Play level 2").tap(); sleep(2); shot("9-sideways-level"); XCUIDevice.shared.orientation = .portrait
        }
    }
}
