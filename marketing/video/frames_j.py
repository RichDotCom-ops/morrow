import asyncio,base64,os
from playwright.async_api import async_playwright
FPS=30;DUR=24.4
os.makedirs("fr_j",exist_ok=True)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        pg=await b.new_page(viewport={"width":720,"height":1280})
        await pg.goto("http://localhost:8111/scene_j.html");await pg.wait_for_function("window.ready===true",timeout=30000)
        for i in range(int(DUR*FPS)):
            d=await pg.evaluate(f"(()=>{{renderAt({i/FPS});return document.querySelector('canvas').toDataURL('image/jpeg',.92)}})()")
            open(f"fr_j/{i:04d}.jpg","wb").write(base64.b64decode(d.split(",")[1]))
        await b.close()
asyncio.run(main())
