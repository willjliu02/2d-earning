import Foundation

@main
struct OfflineGameTests {
    static func main() throws {
        let files = FileManager.default
        let root = URL(fileURLWithPath: files.currentDirectoryPath, isDirectory: true)
        precondition(OfflineGame.entryPoint(in: root) == root.appendingPathComponent("index.html"))
        precondition(OfflineGame.entryPoint(in: nil) == nil)

        let temp = ProcessInfo.processInfo.environment["TMPDIR"] ?? files.temporaryDirectory.path
        let fixture = URL(fileURLWithPath: temp).appendingPathComponent(UUID().uuidString)
        try files.createDirectory(at: fixture.appendingPathComponent("web"), withIntermediateDirectories: true)
        defer { try? files.removeItem(at: fixture) }
        let index = fixture.appendingPathComponent("index.html")
        let script = fixture.appendingPathComponent("web/app.js")
        try Data().write(to: index)
        precondition(OfflineGame.entryPoint(in: fixture) == nil, "Missing app.js")
        try Data().write(to: script)
        precondition(OfflineGame.entryPoint(in: fixture) == index)
        try files.removeItem(at: index)
        precondition(OfflineGame.entryPoint(in: fixture) == nil, "Missing index.html")
        print("Offline game resource checks passed")
    }
}
