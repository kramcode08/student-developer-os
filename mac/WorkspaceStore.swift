import Foundation

/// A stable workspace path, independent of the calendar, web cache and application version.
final class WorkspaceStore {
    let folder: URL
    private let files = FileManager.default
    private var current: URL { folder.appendingPathComponent("Workspace.json") }
    private var previous: URL { folder.appendingPathComponent("Previous.json") }
    private var lastRead: Data?
    private var opened = false

    init(folder: URL) { self.folder = folder }

    func load() throws -> String? {
        try files.createDirectory(at: folder, withIntermediateDirectories: true,
                                  attributes: [.posixPermissions: 0o700])
        if !files.fileExists(atPath: current.path) {
            guard !files.fileExists(atPath: previous.path) else { throw StoreError.missing }
            lastRead = nil
            opened = true
            return nil
        }
        let bytes = try Data(contentsOf: current)
        guard let text = String(data: bytes, encoding: .utf8) else { throw StoreError.invalid }
        lastRead = bytes
        opened = true
        return text
    }

    // Refuse to overwrite an externally replaced file or silently create a blank one on failure.
    func save(_ text: String, now: Date = Date()) throws {
        guard opened else { throw StoreError.missing }
        let bytes = Data(text.utf8)
        guard let document = try JSONSerialization.jsonObject(with: bytes) as? [String: Any],
              document["version"] as? Int == 1,
              let data = document["data"] as? [String: Any],
              let profiles = data["profiles"] as? [[String: Any]], profiles.count == 1,
              profiles.first?["id"] as? String == "me" else { throw StoreError.invalid }
        if let old = lastRead {
            guard try Data(contentsOf: current) == old else { throw StoreError.changed }
            if old == bytes { return }
            try old.write(to: previous, options: .atomic)
            // Before the first edit of a local day, retain the last saved state.
            let formatter = DateFormatter()
            formatter.locale = Locale(identifier: "en_US_POSIX")
            formatter.timeZone = .current
            formatter.dateFormat = "yyyy-MM-dd"
            let day = formatter.string(from: now)
            let copy = folder.appendingPathComponent("Before-" + day + ".json")
            if !files.fileExists(atPath: copy.path) {
                try old.write(to: copy, options: .atomic)
            }
        } else if files.fileExists(atPath: current.path) {
            throw StoreError.changed
        }
        try bytes.write(to: current, options: .atomic)
        lastRead = bytes
    }

    func recoveryFiles() throws -> [String] {
        let names = try files.contentsOfDirectory(atPath:folder.path)
        var list = names.filter { $0 == "Previous.json" || ($0.hasPrefix("Before-") && $0.hasSuffix(".json")) }.sorted(by: >)
        let exports = folder.appendingPathComponent("Exports")
        if files.fileExists(atPath:exports.path) {
            list += try files.contentsOfDirectory(atPath:exports.path).filter {
                $0.hasPrefix("Student Developer OS ") && $0.hasSuffix(".json")
            }.sorted(by: >).map { "Exports/" + $0 }
        }
        return list
    }

    func recovery(_ name: String) throws -> String {
        guard try recoveryFiles().contains(name) else { throw StoreError.invalid }
        let url = folder.appendingPathComponent(name).resolvingSymlinksInPath()
        guard url.path.hasPrefix(folder.resolvingSymlinksInPath().path + "/") else { throw StoreError.invalid }
        return try String(contentsOf:url,encoding:.utf8)
    }

    func export(_ text: String) throws -> URL {
        let exports = folder.appendingPathComponent("Exports")
        try files.createDirectory(at: exports, withIntermediateDirectories: true)
        let stamp = ISO8601DateFormatter().string(from: Date()).replacingOccurrences(of: ":", with: "-")
        let name = "Student Developer OS " + stamp + " " + UUID().uuidString.prefix(6) + ".json"
        let file = exports.appendingPathComponent(String(name))
        try Data(text.utf8).write(to:file, options:.atomic)
        return file
    }

    enum StoreError: Error { case invalid, missing, changed }
}
