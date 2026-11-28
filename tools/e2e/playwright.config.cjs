const {defineConfig,devices}=require('@playwright/test');
module.exports=defineConfig({
  testDir:'./specs', timeout:45000, expect:{timeout:10000},
  forbidOnly:!!process.env.CI, retries:0, workers:2, reporter:'list',
  use:{baseURL:'http://127.0.0.1:4173',locale:'en-US',timezoneId:'UTC',serviceWorkers:'block',trace:'retain-on-failure',screenshot:'only-on-failure'},
  projects:[
    {name:'chromium',use:{...devices['Desktop Chrome'],viewport:{width:1280,height:900}}},
    {name:'webkit',use:{...devices['Desktop Safari'],viewport:{width:1280,height:900}}},
  ],
  webServer:{command:'node serve-static.cjs',url:'http://127.0.0.1:4173/cs2-integrity-hub/',reuseExistingServer:false,timeout:15000},
});
