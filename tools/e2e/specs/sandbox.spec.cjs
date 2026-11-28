const {test,expect}=require('@playwright/test');
const home='/cs2-integrity-hub/';
async function tab(page,name){await page.getByRole('button',{name,exact:true}).filter({visible:true}).first().click();}
test.beforeEach(async({page})=>{
  const violations=[],errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  await page.route('**/*',async route=>{
    const u=new URL(route.request().url());
    if(u.origin!=='http://127.0.0.1:4173'||!u.pathname.startsWith(home)||u.pathname.includes('/api/')){
      violations.push(u.origin+u.pathname);return route.abort();
    }
    await route.continue();
  });
  page.__violations=violations;page.__errors=errors;
  await page.goto(home);
  await expect(page.getByRole('heading',{name:'CS2 Integrity Hub - Interactive Sandbox'})).toBeVisible();
});
test.afterEach(async({page})=>{expect(page.__violations).toEqual([]);expect(page.__errors).toEqual([])});
test('six profiles and sparse data',async({page})=>{
  for(const name of ['ATLAS','VECTOR','NOVA','ECHO','ORBIT','CIPHER']){
    await page.getByRole('button',{name,exact:true}).click();
    await expect(page.getByRole('heading',{name,exact:true})).toBeVisible();
  }
  await page.getByRole('button',{name:'NOVA',exact:true}).click();
  await tab(page,'Skill Engine');
  await expect(page.getByText('Insufficient observed performance data')).toBeVisible();
});
test('metric dialog keyboard and focus restoration',async({page})=>{
  const trigger=page.locator('button[aria-haspopup="dialog"]').first();
  await trigger.focus();await page.keyboard.press('Enter');
  const dialog=page.getByRole('dialog');await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('button',{name:'Close metric inspector'})).toBeFocused();
  await page.keyboard.press('Shift+Tab');await expect(dialog.locator(':focus')).toHaveCount(1);
  await page.keyboard.press('Escape');await expect(dialog).not.toBeVisible();await expect(trigger).toBeFocused();
});
test('comparison is restricted to fictional profiles',async({page})=>{
  await tab(page,'Compare');
  const select=page.getByLabel('Second synthetic profile');
  await expect(select.locator('option')).toHaveCount(6);
  await select.selectOption('sandbox:vector');
  await page.getByRole('button',{name:'Compare',exact:true}).last().click();
  await expect(page.getByText('Metrics',{exact:true}).last()).toBeVisible();
  await expect(page.getByText('VECTOR',{exact:true}).last()).toBeVisible();
});
test('quality lab presets and policy',async({page})=>{
  await tab(page,'Data Quality Lab');
  await expect(page.getByRole('heading',{name:'Interactive Data Quality Lab'})).toBeVisible();
  await page.getByRole('button',{name:'Conflict example'}).click();
  await expect(page.getByText(/Analytical metric policy: Not eligible/)).toBeVisible();
  await page.getByRole('button',{name:'Duplicate example'}).click();
  await expect(page.getByText(/Duplicate origin: not counted twice/).first()).toBeVisible();
  await page.getByRole('button',{name:'Reset experiment'}).click();
  await page.getByRole('group',{name:'Synthetic source B'}).getByLabel('Allow analysis').uncheck();
  await expect(page.getByText('Excluded by analysis policy')).toBeVisible();
});
for(const width of [390,768,1280,1920]){
  test('responsive dashboard '+width,async({page})=>{
    await page.setViewportSize({width,height:900});
    for(const name of ['Overview','Skill Engine','Smurf Analysis','Integrity','Raw Sources','Compare','Demo Analyzer','Data Sources','Data Quality Lab']){
      await tab(page,name);
      const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth+2);
      expect(overflow,name).toBe(false);
    }
  });
}
test('skip link and reduced motion',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link',{name:'Skip to sandbox content'})).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#sandbox-main')).toBeFocused();
});
test('static export exposes no API',async({request})=>{
  const res=await request.get(home+'api/v1/providers/status');expect(res.status()).toBe(404);
});

test('canonical skill index agrees across summary detail and comparison',async({page})=>{
  const index=page.getByTestId('skill-index-value');
  await expect(index).toHaveText(/63\s*\/\s*100/);
  await tab(page,'Skill Engine');
  await expect(page.getByText('63/100',{exact:true})).toBeVisible();
  await tab(page,'Compare');
  await page.getByLabel('Second synthetic profile').selectOption('sandbox:vector');
  await page.getByRole('button',{name:'Compare',exact:true}).last().click();
  const row=page.getByRole('row').filter({has:page.getByRole('rowheader',{name:'Heuristic Skill Index',exact:true})});
  await expect(row.getByRole('cell').first()).toHaveText('63');
  await page.getByRole('button',{name:'NOVA',exact:true}).click();
  await expect(page.getByTestId('skill-index-value')).toHaveCount(0);
});
test('radar labels fit the actual SVG in skill and comparison',async({page})=>{
  async function check(){
    const radar=page.getByRole('img',{name:/Radar chart:/});
    await expect(radar).toBeVisible();
    const result=await radar.evaluate(svg=>{
      const v=svg.viewBox.baseVal;
      return {width:svg.getBoundingClientRect().width,labels:Array.from(svg.querySelectorAll('text')).map(t=>{
        const b=t.getBBox();return {text:t.textContent,inside:b.x>=v.x&&b.y>=v.y&&b.x+b.width<=v.x+v.width&&b.y+b.height<=v.y+v.height};
      })};
    });
    expect(result.width).toBeGreaterThan(250);
    expect(result.labels).toHaveLength(5);
    expect(result.labels.every(l=>l.inside)).toBe(true);
    expect(result.labels.some(l=>l.text.includes('Consistency'))).toBe(true);
  }
  await tab(page,'Skill Engine');
  await check();
  await page.setViewportSize({width:390,height:844});
  await check();
  await page.setViewportSize({width:1280,height:900});
  await tab(page,'Compare');
  await page.getByLabel('Second synthetic profile').selectOption('sandbox:vector');
  await page.getByRole('button',{name:'Compare',exact:true}).last().click();
  await check();
});
test('synthetic diagnostics do not imply live transport or API availability',async({page})=>{
  await tab(page,'Data Sources');
  await expect(page.getByText('No network timing',{exact:true})).toHaveCount(2);
  await expect(page.getByText(/LOCAL FIXTURE/)).toHaveCount(2);
  await expect(page.getByText(/LINK OUT/)).toHaveCount(0);
  await tab(page,'Raw Sources');
  await expect(page.getByText(/OFFLINE FIXTURE/)).toBeVisible();
  await tab(page,'Demo Analyzer');
  await expect(page.getByText('STATUS: OFFLINE SANDBOX / NO API')).toBeVisible();
  await expect(page.getByText(/501 API/)).toHaveCount(0);
});
test('lab native range responds to keyboard and recomputes results',async({page})=>{
  await tab(page,'Data Quality Lab');
  const a=page.getByRole('group',{name:'Synthetic source A'}).getByRole('slider').first();
  await expect(a).toHaveValue('55');
  await a.focus();await page.keyboard.press('ArrowRight');
  await expect(a).toHaveValue('56');
  await expect(page.getByText('60.5%',{exact:true})).toHaveCount(2);
  await page.getByRole('button',{name:'Reset experiment'}).click();
  await expect(a).toHaveValue('55');
  await expect(page.getByText('60.0%',{exact:true})).toHaveCount(2);
});
