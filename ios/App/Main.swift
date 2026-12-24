import AVFoundation
import UIKit
import WebKit

/// The whole app: one full-screen page, fed from the files inside the app. Nothing is loaded from the internet.
@main final class Main: UIResponder, UIApplicationDelegate {
    var window: UIWindow?

    func application(_ app: UIApplication, didFinishLaunchingWithOptions options: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        try? AVAudioSession.sharedInstance().setCategory(.ambient)      // her own music plays on, and the silent switch is obeyed
        window = UIWindow(frame: UIScreen.main.bounds)
        window?.rootViewController = Workshop()
        window?.makeKeyAndVisible()
        return true
    }
}

final class Workshop: UIViewController, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler {
    private let ground = UIColor(red: 6/255, green: 38/255, blue: 43/255, alpha: 1), files = Files(), kept = Kept(), buzzer = Buzzer()
    private var web: WKWebView!

    override var prefersStatusBarHidden: Bool { true }
    override var prefersHomeIndicatorAutoHidden: Bool { true }
    override var preferredScreenEdgesDeferringSystemGestures: UIRectEdge { [.bottom, .top] }     // a drag at the edge moves a block first

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = ground
        #if DEBUG
        // For the tests: -fresh starts as on a new phone, -forget loses what the page itself has stored.
        let words = ProcessInfo.processInfo.arguments
        if words.contains("-fresh") { kept.clear() }
        if words.contains("-fresh") || words.contains("-forget") {
            return WKWebsiteDataStore.default().removeData(ofTypes: WKWebsiteDataStore.allWebsiteDataTypes(), modifiedSince: .distantPast) { self.open() }
        }
        #endif
        open()
    }

    private func open() {
        web?.configuration.userContentController.removeScriptMessageHandler(forName: "app")
        web?.removeFromSuperview()
        let setup = WKWebViewConfiguration()
        setup.setURLSchemeHandler(files, forURLScheme: Files.scheme)
        setup.mediaTypesRequiringUserActionForPlayback = []
        setup.allowsInlineMediaPlayback = true
        setup.userContentController.add(self, name: "app")
        web = WKWebView(frame: view.bounds, configuration: setup)
        web.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        web.isOpaque = false
        web.backgroundColor = ground
        web.scrollView.backgroundColor = ground
        web.scrollView.isScrollEnabled = false
        web.scrollView.bounces = false
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.allowsLinkPreview = false
        web.navigationDelegate = self
        web.uiDelegate = self
        view.addSubview(web)
        web.load(URLRequest(url: URL(string: Files.scheme + "://game/index.html")!))
    }

    /// Runs before the game: puts her progress back in place, and gives the page what Safari does not have: vibration and a clipboard.
    private func bridge() -> String {
        let data = (try? JSONSerialization.data(withJSONObject: kept.all)) ?? Data("{}".utf8), saved = String(decoding: data, as: UTF8.self)
        return """
        (() => {
          const tell = m => webkit.messageHandlers.app.postMessage(m), saved = \(saved), P = Storage.prototype, {setItem, removeItem, clear} = P;
          for (const k in saved) if (localStorage.getItem(k) === null) setItem.call(localStorage, k, saved[k]);
          P.setItem = function (k, v) { setItem.call(this, k, v); if (this === localStorage) tell({set:String(k), to:String(v)}); };
          P.removeItem = function (k) { removeItem.call(this, k); if (this === localStorage) tell({drop:String(k)}); };
          P.clear = function () { clear.call(this); if (this === localStorage) tell({empty:true}); };
          Object.defineProperty(navigator, 'vibrate', {value:p => { tell({buzz:[].concat(p)}); return true; }});
          Object.defineProperty(navigator, 'clipboard', {value:{writeText:t => { tell({copy:String(t)}); return Promise.resolve(); }}});
        })();
        """
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame, let m = message.body as? [String: Any] else { return }
        if let key = m["set"] as? String, let value = m["to"] as? String { kept.set(key, value) }
        if let key = m["drop"] as? String { kept.set(key, nil) }
        if m["empty"] != nil { kept.clear() }
        if let beats = m["buzz"] as? [NSNumber] { buzzer.play(beats.map(\.doubleValue)) }
        if let text = m["copy"] as? String { UIPasteboard.general.string = text }
    }

    /// Only one kind of link leaves the game: a message to him, which opens her own Messages with the words filled in.
    func webView(_ view: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = action.request.url else { return decisionHandler(.cancel) }
        if url.scheme == "sms" { UIApplication.shared.open(url) }
        if url.scheme == Files.scheme, action.targetFrame?.isMainFrame == true {        // also when the page reloads itself, with what is kept by then
            view.configuration.userContentController.removeAllUserScripts()
            view.configuration.userContentController.addUserScript(WKUserScript(source: bridge(), injectionTime: .atDocumentStart, forMainFrameOnly: true))
        }
        decisionHandler([Files.scheme, "blob", "about"].contains(url.scheme ?? "") ? .allow : .cancel)
    }

    /// Short of memory, the system may close the page behind the app; then it opens again, and everything saved is still there.
    func webViewWebContentProcessDidTerminate(_ view: WKWebView) { open() }
}

/// Answers the page's requests from the folder Game inside the app.
final class Files: NSObject, WKURLSchemeHandler {
    static let scheme = "workshop"
    private let root = Bundle.main.resourceURL!.appendingPathComponent("Game").standardizedFileURL, queue = DispatchQueue(label: "files", qos: .userInitiated, attributes: .concurrent)
    private var waiting = Set<ObjectIdentifier>()
    private let types = ["html": "text/html; charset=utf-8", "webp": "image/webp", "mp3": "audio/mpeg"]

    func webView(_ view: WKWebView, start task: WKURLSchemeTask) {
        let url = task.request.url!, file = root.appendingPathComponent(url.path).standardizedFileURL, id = ObjectIdentifier(task)
        waiting.insert(id)
        queue.async {
            let data = file.path.hasPrefix(self.root.path + "/") ? try? Data(contentsOf: file) : nil
            DispatchQueue.main.async {
                guard self.waiting.remove(id) != nil else { return }                       // the page no longer wants it
                let head = ["Content-Type": self.types[file.pathExtension] ?? "application/octet-stream", "Content-Length": String(data?.count ?? 0), "Cache-Control": "no-store"]
                task.didReceive(HTTPURLResponse(url: url, statusCode: data == nil ? 404 : 200, httpVersion: "HTTP/1.1", headerFields: head)!)
                task.didReceive(data ?? Data())
                task.didFinish()
            }
        }
    }

    func webView(_ view: WKWebView, stop task: WKURLSchemeTask) { waiting.remove(ObjectIdentifier(task)) }
}

/// A second copy of her progress, in a file of the app's own. iOS may tidy away what a page stores; it leaves this alone, and iCloud backups include it.
final class Kept {
    private(set) var all: [String: String] = [:]
    private let file: URL

    init() {
        let folder = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
        try? FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        file = folder.appendingPathComponent("progress.json")
        if let data = try? Data(contentsOf: file), let old = try? JSONDecoder().decode([String: String].self, from: data) { all = old }
    }

    func set(_ key: String, _ value: String?) { if all[key] != value { all[key] = value; write() } }
    func clear() { all = [:]; write() }
    private func write() { if let data = try? JSONEncoder().encode(all) { try? data.write(to: file, options: .atomic) } }
}

/// The game speaks in milliseconds on, off, on…; the phone taps once for every "on", harder for the longer ones.
final class Buzzer {
    private let soft = UIImpactFeedbackGenerator(style: .light), firm = UIImpactFeedbackGenerator(style: .medium), hard = UIImpactFeedbackGenerator(style: .heavy)

    func play(_ beats: [Double]) {
        var at = 0.0
        for (i, ms) in beats.prefix(15).enumerated() {
            if i % 2 == 0 {
                let tap = ms < 14 ? soft : ms < 32 ? firm : hard
                if at == 0 { tap.impactOccurred() } else { DispatchQueue.main.asyncAfter(deadline: .now() + at/1000) { tap.impactOccurred() } }
            }
            at += ms
        }
    }
}
