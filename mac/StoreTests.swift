import Foundation

@main
struct StoreTests {
    static func main() throws {
        let fm = FileManager.default
        let dir = fm.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        defer { try? fm.removeItem(at: dir) }
        let a = WorkspaceStore(folder:dir)
        let first = try a.load()
        precondition(first == nil)
        let day1 = Calendar.current.date(from:DateComponents(year:2027,month:1,day:3,hour:23,minute:59))!
        let day2 = day1.addingTimeInterval(120)
        let empty = #"{"version":1,"data":{"profiles":[{"id":"me"}],"tasks":[]}}"#
        let sunday = empty.replacingOccurrences(of:"[]",with:#"[{"title":"Keep me"}]"#)
        let monday = sunday.replacingOccurrences(of:"Keep me",with:"Keep me on Monday")
        try a.save(empty,now:day1)
        try a.save(sunday,now:day1)
        let b = WorkspaceStore(folder:dir)
        let reopened = try b.load()
        precondition(reopened == sunday)
        try b.save(monday,now:day2)
        let saved = try WorkspaceStore(folder:dir).load()
        precondition(saved == monday)
        for file in ["Before-2027-01-03.json","Before-2027-01-04.json","Previous.json"] {
            let value = try String(contentsOf:dir.appendingPathComponent(file),encoding:.utf8)
            precondition(value == (file.contains("01-03") ? empty : sunday))
        }
        let exported = try b.export(monday)
        let restored = try String(contentsOf:exported,encoding:.utf8)
        precondition(restored == monday)
        let copies = try b.recoveryFiles()
        precondition(copies.count == 4)
        let last = try b.recovery("Previous.json")
        let exportText = try b.recovery("Exports/" + exported.lastPathComponent)
        precondition(last == sunday && exportText == monday)
        do {
            try a.save(empty)
            fatalError("Stale writer overwrote a newer version")
        } catch WorkspaceStore.StoreError.changed {}
        do {
            try b.save("{}")
            fatalError("Malformed document saved")
        } catch WorkspaceStore.StoreError.invalid {}
        try fm.removeItem(at:dir.appendingPathComponent("Workspace.json"))
        do {
            _ = try WorkspaceStore(folder:dir).load()
            fatalError("Missing workspace was silently reset")
        } catch WorkspaceStore.StoreError.missing {}
        print("Passed native restart, midnight, export, recovery, invalid input and stale-write checks")
    }
}
