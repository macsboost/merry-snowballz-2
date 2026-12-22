import subprocess,base64,pathlib
from playwright.sync_api import sync_playwright
subprocess.run(['node_modules/.bin/esbuild','tools/sprites.js','--bundle','--outfile=/tmp/scene.js'],check=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=b.new_page();p.on('pageerror',lambda e:print(e));p.add_script_tag(path='/tmp/scene.js')
 for name,cmd in [('lane','bg(false)'),('tall','bg(true)'),('rivals','cast()')]:
  pathlib.Path('media/'+name+'.webp').write_bytes(base64.b64decode(p.evaluate(cmd)))
 b.close()
