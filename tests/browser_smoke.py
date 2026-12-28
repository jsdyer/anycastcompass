from pathlib import Path
import json
import os
import contextlib,http.server,socketserver,threading
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
def hosting(page,base):
    ix='https://coolcode.ca/ix-ledger/?network=AS25152#network'
    for width in [320,1200]:
        page.set_viewport_size(dict(width=width,height=940))
        page.goto(base)
        assert page.locator(f'#k-root a[href="{ix}"]').is_visible()
        page.locator('#k-root a[href="./hosting-k-root/"]').click()
        page.wait_for_selector('#demo')
        assert page.locator(f'a[href="{ix}"]').is_visible()
        assert page.locator('#route').get_attribute('data-to')=='remote'
        for mode,dest in [('local','local'),('other','remote'),('cached','none')]:
            page.click('[data-mode='+mode+']')
            assert page.locator('#route').get_attribute('data-to')==dest
            assert ('193.0.14.129' in page.inner_text('#address'))==(dest!='none')
        page.fill('#once','1200')
        page.fill('#monthly','25')
        assert '$1,500.00' in page.inner_text('#cost')
        page.fill('#monthly','-1')
        assert '$1,500.00' not in page.inner_text('#cost')
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')

class Handler(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*args,**kwargs):super().__init__(*args,directory=str(ROOT/'dist'),**kwargs)
 def log_message(self,*args):pass
with socketserver.TCPServer(('127.0.0.1',0),Handler) as server:
 threading.Thread(target=server.serve_forever,daemon=True).start()
 with sync_playwright() as p:
  browser=p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH") or None);page=browser.new_page(viewport={'width':1280,'height':900});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(f'http://127.0.0.1:{server.server_address[1]}/');page.locator('#rows tr').first.wait_for(timeout=60000)
  page.set_viewport_size({'width':390,'height':844})
  page.locator('#probe option').first.wait_for(state='attached')
  if page.is_visible('#compare-region'):
   assert page.locator('#compare-region').bounding_box()['y'] < 530
   assert page.locator('#play-both').bounding_box()['y'] < 620
  page.set_viewport_size({'width':1280,'height':900})
  assert page.locator('#archive-count').inner_text().endswith(('capture','captures'))
  for target in ('play','explorer','diary'):
   page.locator(f'.bearings a[href="#{target}"]').click()
   assert page.url.endswith('#'+target) and page.locator('#'+target).is_visible()
  assert 'one of 13 root services' in page.locator('#k-root').inner_text()
  assert page.locator('#k-root a').first.get_attribute('href') == 'https://www.ripe.net/analyse/dns/k-root/'
  page.locator('#query').fill('zzzz_no_such_record_5938');assert page.locator('#rows tr').count()==0;assert page.locator('#empty').is_visible()
  page.locator('#query').fill('');page.locator('#rows tr button').first.click();assert page.locator('#detail').is_visible()
  with page.expect_download() as download:page.locator('#export').click()
  assert download.value.suggested_filename.endswith('.csv')
  page.locator('#snapshot').select_option(index=1);page.locator('#rows tr').first.wait_for(timeout=60000)
  page.set_viewport_size({'width':320,'height':780})
  assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
  city = page.locator('.city-bars [data-code]').first
  code = city.get_attribute('data-code')
  city.locator('button').press('Enter')
  assert page.locator('#snapshot').input_value() == 'current'
  assert page.locator('#filter-root').input_value() == 'K'
  assert page.locator('#rows tr').count()
  assert all('.'+code+'.k.ripe.net' in reply.lower() for reply in page.locator('#rows tr button').all_inner_texts())
  assert page.locator('#detail').is_hidden()
  page.locator('#clear').click()
  assert page.locator('#filter-root').input_value() == page.locator('#query').input_value() == ''
  page.set_viewport_size({'width':1280,'height':900})
  page.locator('body').press('Control+Home');(ROOT/'browser-checks').mkdir(exist_ok=True);page.screenshot(path=str(ROOT/'browser-checks/desktop.png'),full_page=False)
  page.set_viewport_size({'width':390,'height':844});page.screenshot(path=str(ROOT/'browser-checks/mobile.png'),full_page=False)
  assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1'), 'Mobile viewport overflow'
  case = page.get_by_role('link', name='Inspect the matched probe records')
  assert case.is_visible()
  case.click()
  page.wait_for_url('**/compare/?city=Different+city+code#pair-2026112213-2026120413')
  assert page.locator('#city').input_value() == 'Different city code'
  rows = page.locator('#pair-2026112213-2026120413 tbody tr:visible')
  assert rows.count() == 3
  expected = {'6888': 'Palermo, Italy', '50363': 'Miami, United States', '53016': 'Palermo, Italy'}
  for row in rows.all():
   assert expected[row.locator('th').inner_text()] in row.locator('td').nth(0).inner_text()
   assert 'Maracaibo, Venezuela' in row.locator('td').nth(1).inner_text()
  assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1'), 'Mobile comparison overflow'
  assert not errors,errors
  replay=browser.new_page(viewport={'width':320,'height':740},reduced_motion='reduce')
  replay.on('pageerror',lambda e:errors.append(str(e)))
  loads=[]
  replay.on('request',lambda r:loads.append(r.url))
  replay.goto(f'http://127.0.0.1:{server.server_address[1]}/?embed=1#play')
  replay.locator('#probe option').first.wait_for(state='attached')
  assert not any('current.json' in u for u in loads)
  assert not replay.locator('#explorer').is_visible()
  assert replay.evaluate('document.documentElement.scrollWidth <= innerWidth')
  replay.locator('#play .guide summary').click()
  assert replay.locator('.dial-explain').is_visible()
  assert 'anycast' in replay.locator('.dial-explain').inner_text()
  replay.locator('#play .guide summary').click()
  assert 'actual path is unknown' in replay.locator('.dial-key').last.inner_text()
  if replay.locator('#example').is_visible():
   assert not replay.locator('#map-panel').is_visible()
   assert replay.locator('.transit b').all_inner_texts()==['193.0.14.129']*2
   assert replay.locator('.copy').all_inner_texts()==['Which copy?']*2
   assert len(set(replay.locator('.network').all_inner_texts()))==2
   play=replay.locator('#play-both')
   stage=replay.locator('#example-pair')
   play.click()
   assert stage.get_attribute('data-step')=='1'
   assert 'Pause' in play.inner_text()
   play.click()
   assert 'Continue' in play.inner_text()
   assert stage.evaluate("e=>e.style.getPropertyValue('--distance')")=='50%'
   replay.locator('#next-step').click()
   assert stage.get_attribute('data-step')=='2'
   assert all('←' in s for s in replay.locator('.message').all_inner_texts())
   replay.locator('#next-step').click()
   cities=replay.locator('.copy').all_inner_texts()
   assert len(set(cities))==2
   assert all(city in replay.locator('#stage-title').inner_text() for city in cities)
   assert 'Replay both' in play.inner_text()
   assert len(set(replay.locator('#pair-records a').evaluate_all('links=>links.map(a=>a.href)')))==2
   replay.locator('.duet-steps button').first.click()
   assert stage.get_attribute('data-step')=='0'
   options=replay.locator('#compare-region option').all_text_contents()
   if len(options)>1:
    other=next(r for r in options if r!=replay.locator('#compare-region').input_value())
    replay.locator('#compare-region').select_option(other)
    assert other in replay.locator('#example-story').inner_text()
    assert replay.locator('#from-region').text_content()==other
   replay.locator('#map-toggle').click()
   assert replay.locator('#map-panel').is_visible()
   assert replay.evaluate('document.documentElement.scrollWidth <= innerWidth')
  pins=replay.locator('.pin')
  assert pins.count()==13
  for pin in pins.all():
   pin.click()
   assert pin.get_attribute('aria-pressed')=='true'
   if 'no-tests' in pin.get_attribute('class'):
    assert replay.locator('#coverage-note').is_visible()
    assert pin.get_attribute('title') in replay.inner_text('#coverage-title')
    assert not replay.locator('#cable').get_attribute('d')
    assert replay.locator('#see-record').is_hidden()
   else:
    assert replay.locator('#from-region').inner_text()==pin.get_attribute('title')
  replay.locator('.pin:not(.no-tests)').first.click()
  for city in replay.locator('.node').all():
   city.click()
   assert replay.locator('#to-city').inner_text().startswith(city.inner_text())
   assert replay.inner_text('#map-address strong')=='193.0.14.129'
   assert replay.inner_text('#reply-city')==replay.inner_text('#to-city')
   assert replay.locator('#cable').get_attribute('d')
   assert not replay.locator('#packet').is_visible()
  replay.locator('#map-panel .fine-tune summary').click()
  if replay.locator('#sample').is_enabled():
   replay.locator('#sample').press('Home')
   assert replay.locator('#position').inner_text().startswith('1 of')
  replay.locator('#see-record').click()
  replay.locator('#detail').wait_for()
  assert replay.locator('#rows tr').count()==1
  assert replay.locator('#detail h3').bounding_box()['y'] < 240
  assert replay.locator('#detail .result-time').is_visible()
  replay.click('#detail summary')
  assert replay.is_visible('#detail dl')
  assert not errors,errors
  replay.goto(f'http://127.0.0.1:{server.server_address[1]}/?example=manitoba#map-panel')
  replay.locator('.history-choice').first.wait_for()
  assert replay.locator('#compare-region').input_value()=='Manitoba'
  assert replay.locator('.history-choice span').all_text_contents()==['15 of 15']*2
  assert 'Miami' in replay.inner_text('#map-result')
  assert '65.29 ms' in replay.inner_text('#one-time')
  assert '13685' in replay.inner_text('#map-origin')
  assert 'Miami' in replay.inner_text('#reply-city')
  address=replay.locator('#map-address')
  assert address.is_visible() and '193.0.14.129' in address.inner_text()
  initial=address.evaluate('e=>[e.offsetLeft,e.offsetTop]')
  replay.locator('.history-choice').last.click()
  assert 'Amsterdam' in replay.inner_text('#map-result')
  assert '96.6 ms' in replay.inner_text('#one-time')
  assert '12093' in replay.inner_text('#map-origin')
  assert 'Amsterdam' in replay.inner_text('#reply-city')
  assert '193.0.14.129' in address.inner_text()
  assert address.evaluate('e=>[e.offsetLeft,e.offsetTop]')==initial
  # The line meets the printed address on both sides, including after resizing.
  for width in (1200,320):
   replay.set_viewport_size({'width':width,'height':740})
   replay.wait_for_function('''() => {
     const tag=document.querySelector('#map-address').getBoundingClientRect();
     const wire=document.querySelector('#wire').getBoundingClientRect();
     const path=document.querySelector('#cable').getAttribute('d');
     const [a,b]=path.split(' M');
     const [x,y]=a.split(' ').pop().split(',').map(Number);
     const [u,v]=b.split(' V')[0].split(',').map(Number);
     return Math.abs(x+wire.left-tag.left-tag.width/2)<1 && x===u &&
       Math.abs(y+wire.top-tag.top)<1 && Math.abs(v+wire.top-tag.bottom)<1;
   }''')
  assert replay.locator('.test-strip i.chosen').count()==1
  replay.locator('.pin[title=Ontario]').click()
  replay.click('#all-devices')
  replay.locator('.history-choice').last.click()
  replay.click('#all-devices')
  assert replay.locator('.selected-reading').is_visible()
  assert replay.evaluate('document.documentElement.scrollWidth <= innerWidth')
  pei=replay.get_by_role('button',name='PEI · Prince Edward Island · No tests this hour')
  pei.focus()
  pei.press('Enter')
  assert 'None of the devices selected' in replay.inner_text('#coverage-reason')
  assert replay.locator('#map-address').is_hidden()
  assert replay.locator('#send').is_hidden()
  assert replay.locator('#single-test').is_hidden()
  assert replay.locator('#latest-region').get_attribute('href')=='?region=PE#map-panel'
  assert replay.evaluate('document.documentElement.scrollWidth <= innerWidth')
  replay.locator('.pin[title="Nova Scotia"]').click()
  assert replay.locator('#coverage-note').is_hidden()
  assert replay.inner_text('#from-region')=='Nova Scotia'
  # A future hour may select a PEI device with or without a K-root test.
  # Reuse a fixture only inside this intercepted browser request.
  data=json.loads((ROOT/'dist/data/manitoba-example.json').read_text())
  data['selectedRegions'].append('Prince Edward Island')
  replay.route('**/data/replay.json',lambda route:route.fulfill(json=data))
  url=f'http://127.0.0.1:{server.server_address[1]}/?region=PEI#map-panel'
  replay.goto(url)
  replay.locator('#coverage-note').wait_for()
  assert 'included a device' in replay.inner_text('#coverage-reason')
  data['probes'][0]['region']='Prince Edward Island'
  replay.reload()
  replay.locator('#map-address').wait_for()
  assert replay.inner_text('#from-region')=='Prince Edward Island'
  assert replay.locator('.pin[title="Prince Edward Island"]').get_attribute('aria-pressed')=='true'
  assert replay.locator('#coverage-note').is_hidden()
  assert replay.locator('#cable').get_attribute('d')
  hosting(page,f'http://127.0.0.1:{server.server_address[1]}/')
  assert not errors,errors
  browser.close()
 server.shutdown()
print('Desktop/mobile flows and CSV passed')
