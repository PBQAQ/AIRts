#![no_std]
#[link(wasm_import_module = "env")]
extern "C" {
    fn read(field: i32, index: i32) -> i32;
    fn order(verb: i32, kind: i32, east: i32, south: i32);
}
#[no_mangle]
pub extern "C" fn tick(_count: i32, _time: i32) {
    unsafe {
        let mut building = false;
        for (kind, field) in [(13,29),(4,28),(1,0),(14,30),(0,31),(11,0),(2,0),(5,0),(3,0),(6,0)] {
            if read(32, kind) > 0 { continue; }
            let mut best = 0;
            let mut site = -1;
            for index in 0..read(25,0) {
                let score = if field == 0 { 1 } else { read(field,index) };
                if score > best {
                    best = score;
                    site = index;
                }
            }
            if site >= 0 {
                order(1, kind, read(26,site), read(27,site));
                building = true;
                break;
            }
        }
        if !building && read(33,0)>0 && read(32,7)<3 {
            order(1,7,read(34,0),read(35,0));
        }
        if read(1, 0) < 5 { order(2, 0, 0, 0); }
        if read(20, 0) > 25 {
            if read(18, 0)<3 && read(0, 0)>=14 { order(2, 3, 0, 0); }
            order(2, 1, 0, 0);
            order(2, 2, 0, 0);
        }
        let army = read(2, 0) + read(3, 0) + read(18, 0);
        if army >= 6 { order(3, read(5, 0), army-2, 0); }
    }
}
#[panic_handler]
fn panic(_: &core::panic::PanicInfo) -> ! { core::arch::wasm32::unreachable() }
