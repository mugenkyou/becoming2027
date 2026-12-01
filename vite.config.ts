import { defineConfig, type Connect } from 'vite';

const cleanGuideUrls: Connect.NextHandleFunction = (req, _res, next) => {
  const path = req.url?.split('?')[0];
  if (path === '/how-to-plan-your-year' || path === '/12-week-goal-planning' || path === '/2027-goal-setting-guide') {
    req.url = `${path}/index.html`;
  }
  next();
};

// Static multi-page build: landing, interview, live demo and editorial planning guides.
export default defineConfig({
  base: './',
  plugins: [
    {
      name: 'clean-guide-urls',
      configureServer: (server) => { server.middlewares.use(cleanGuideUrls); },
      configurePreviewServer: (server) => { server.middlewares.use(cleanGuideUrls); },
    },
  ],
  build: {
    rollupOptions: {
      input: {
        index: 'index.html',
        demo: 'demo.html',
        create: 'create.html',
        howToPlan: 'how-to-plan-your-year/index.html',
        twelveWeek: '12-week-goal-planning/index.html',
        goalSetting: '2027-goal-setting-guide/index.html',
      },
    },
  },
});
