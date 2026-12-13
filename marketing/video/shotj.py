import asyncio,base64,sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        pg=await b.new_page(viewport={"width":720,"height":1280});pg.on("console",lambda m:print("C:",m.text));pg.on("pageerror",lambda e:print("E:",e))
        await pg.goto("http://localhost:8111/scene_j.html");await pg.wait_for_function("window.ready===true",timeout=30000)
        for t in sys.argv[1:]:
            d=await pg.evaluate(f"(()=>{{renderAt({t});return document.querySelector('canvas').toDataURL('image/jpeg',.85)}})()")
            open(f"/tmp/j{t}.jpg","wb").write(base64.b64decode(d.split(",")[1]))
        await b.close()
asyncio.run(main())
