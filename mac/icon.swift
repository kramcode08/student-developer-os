import AppKit

// Render the app's three-layer mark at each Finder and Dock resolution.
let directory = URL(fileURLWithPath:CommandLine.arguments[1])
func color(_ hex:Int) -> NSColor {
    NSColor(srgbRed:CGFloat((hex>>16)&255)/255,green:CGFloat((hex>>8)&255)/255,
            blue:CGFloat(hex&255)/255,alpha:1)
}
for size in [16,32,128,256,512] {
    for scale in 1...2 {
        let pixels = size * scale
        let rep = NSBitmapImageRep(bitmapDataPlanes:nil,pixelsWide:pixels,pixelsHigh:pixels,
            bitsPerSample:8,samplesPerPixel:4,hasAlpha:true,isPlanar:false,colorSpaceName:.deviceRGB,
            bytesPerRow:0,bitsPerPixel:0)!
        NSGraphicsContext.saveGraphicsState()
        NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep:rep)!
        let transform = AffineTransform(scale:CGFloat(pixels)/1024)
        (transform as NSAffineTransform).concat()
        let base = NSBezierPath(roundedRect:NSRect(x:100,y:100,width:824,height:824),xRadius:190,yRadius:190)
        NSGradient(starting:color(0x131120),ending:color(0x343053))!.draw(in:base,angle:90)
        color(0x4b4267).setStroke()
        base.lineWidth=5
        base.stroke()
        func shape(_ points:[(Int,Int)],_ hex:Int) {
            let path = NSBezierPath()
            for (i,p) in points.enumerated() {
                let point = NSPoint(x:p.0,y:p.1)
                if i == 0 { path.move(to:point) } else { path.line(to:point) }
            }
            path.close()
            color(hex).setFill()
            path.fill()
        }
        shape([(214,641),(512,799),(810,641),(512,483)],0xc2adff)
        for (y,c) in [(514,0x9b79ff),(379,0x7952ff)] {
            shape([(214,y+34),(512,y-124),(810,y+34),(810,y-49),(512,y-207),(214,y-49)],c)
        }
        NSGraphicsContext.restoreGraphicsState()
        let name = "icon_\(size)x\(size)" + (scale == 2 ? "@2x" : "") + ".png"
        try rep.representation(using:.png,properties:[:])!.write(to:directory.appendingPathComponent(name))
    }
}
