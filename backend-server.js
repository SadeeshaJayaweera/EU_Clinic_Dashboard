const http = require('http');
const url = require('url');

const clinics = [
  {
    id: 1,
    clinic_name: "Abbey Green Vets - Broadway Surgery",
    country: "United Kingdom",
    address: "Church Cl, Broadway WR12 7AH",
    phone: "+44 1386 852421",
    timezone: "Europe/London",
    hours: [
      { day_of_week: 0, opening_time: "08:30", closing_time: "18:30", is_closed: false },
      { day_of_week: 1, opening_time: "08:30", closing_time: "18:30", is_closed: false },
      { day_of_week: 2, opening_time: "08:30", closing_time: "18:30", is_closed: false },
      { day_of_week: 3, opening_time: "08:30", closing_time: "18:30", is_closed: false },
      { day_of_week: 4, opening_time: "08:30", closing_time: "18:30", is_closed: false },
      { day_of_week: 5, opening_time: "08:30", closing_time: "13:00", is_closed: false },
      { day_of_week: 6, opening_time: null, closing_time: null, is_closed: true }
    ]
  }
];

const server = http.createServer((req, res) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);

  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Content-Type', 'application/json');

  if (req.method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }

  const pathname = url.parse(req.url).pathname;

  if (pathname === '/health') {
    res.writeHead(200);
    res.end(JSON.stringify({ status: 'ok', timestamp: new Date().toISOString() }));
  } else if (pathname === '/api/clinics') {
    res.writeHead(200);
    res.end(JSON.stringify({ success: true, data: clinics, count: clinics.length }));
  } else if (pathname === '/api/clinics/countries/list') {
    res.writeHead(200);
    res.end(JSON.stringify({ success: true, data: ['United Kingdom'], count: 1 }));
  } else {
    res.writeHead(404);
    res.end(JSON.stringify({ success: false, error: 'Not Found' }));
  }
});

const PORT = 8000;
server.listen(PORT, () => {
  console.log(`✓ Backend running on http://localhost:${PORT}`);
  console.log(`✓ Health check: http://localhost:${PORT}/health`);
  console.log(`✓ API: http://localhost:${PORT}/api/clinics`);
});
