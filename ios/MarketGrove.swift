import Foundation

enum OfflineGame {
    static func entryPoint(in root: URL?) -> URL? {
        guard let root else { return nil }
        let index = root.appendingPathComponent("index.html")
        let app = root.appendingPathComponent("web/app.js")
        guard FileManager.default.isReadableFile(atPath: index.path),
              FileManager.default.isReadableFile(atPath: app.path) else { return nil }
        return index
    }
}

#if os(iOS)
import SwiftUI
import WebKit

@main
struct MarketGroveApp: App {
    var body: some Scene {
        WindowGroup {
            FarmView()
                .ignoresSafeArea()
                .statusBarHidden()
                .persistentSystemOverlays(.hidden)
        }
    }
}

/// Both targets run the same bundled, offline simulation. WebKit owns local saves.
struct FarmView: UIViewRepresentable {
    func makeUIView(context: Context) -> WKWebView {
        let configuration = WKWebViewConfiguration()
        configuration.websiteDataStore = .default()
        let view = WKWebView(frame: .zero, configuration: configuration)
        view.scrollView.isScrollEnabled = false
        view.scrollView.contentInsetAdjustmentBehavior = .never
        view.isOpaque = false
        view.backgroundColor = UIColor(red: 0.56, green: 0.81, blue: 0.33, alpha: 1)
        guard let url = OfflineGame.entryPoint(in: Bundle.main.resourceURL) else {
            view.loadHTMLString("<p>Missing game files. Check Copy Bundle Resources.</p>", baseURL: nil)
            return view
        }
        view.loadFileURL(url, allowingReadAccessTo: url.deletingLastPathComponent())
        return view
    }

    func updateUIView(_ view: WKWebView, context: Context) {}
}
#endif
