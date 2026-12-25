/* Sample data for the app demo. Every project, name and number here is invented.
   Dates are days from today, so the demo always looks current.
   Activity: [name, area, trade, planned start, planned finish, budget hours, actual start, actual finish, % done, hours used per hour earned, critical] */
const TRADES = ['Civil', 'Steel', 'Mechanical', 'Electrical', 'Finishes'];
const PROJECTS = [
  {
    id: 'warehouse', code: 'NW', name: 'Northgate Warehouse', sub: 'Steel store hall, docks and yard',
    areas: ['Store hall', 'Dock and office', 'Yard'],
    acts: [
      ['Site clearance and setting out', 2, 0, -140, -126, 900, -140, -125, 100, 1, 1],
      ['Hall foundations', 0, 0, -128, -88, 7200, -126, -83, 100, 1.08, 1],
      ['Yard drainage', 2, 2, -110, -75, 2800, -106, -70, 100, 1, 0],
      ['Dock and office foundations', 1, 0, -100, -70, 3600, -98, -64, 100, 1.1, 0],
      ['Hall steel columns', 0, 1, -86, -56, 5200, -81, -48, 100, 1.06, 1],
      ['Office block walls', 1, 0, -62, -20, 4800, -58, null, 86, 1.12, 0],
      ['Hall roof steel', 0, 1, -58, -28, 6100, -49, -16, 100, 1.1, 1],
      ['Fire water main', 2, 2, -40, -6, 2400, -36, null, 90, 1.02, 0],
      ['Hall roof sheeting', 0, 1, -30, 5, 4600, -17, null, 48, 1.05, 1],
      ['Yard cable trenches', 2, 3, -24, 10, 2600, -22, null, 68, 0.98, 0],
      ['Hall wall cladding', 0, 1, -14, 24, 4200, -5, null, 10, 1.1, 0],
      ['Hall floor slab', 0, 0, -6, 22, 5400, null, null, 0, 1.05, 1],
      ['Office ventilation', 1, 2, 2, 38, 3100, null, null, 0, 1, 0],
      ['Hall sprinkler piping', 0, 2, 8, 50, 5600, null, null, 0, 1, 1],
      ['Hall lighting and power', 0, 3, 20, 64, 6200, null, null, 0, 1, 0],
      ['Office finishes', 1, 4, 30, 84, 5800, null, null, 0, 1, 0],
      ['Dock levellers and doors', 1, 2, 44, 70, 1900, null, null, 0, 1, 0],
      ['Yard paving', 2, 0, 50, 92, 6400, null, null, 0, 1, 0],
      ['Testing and commissioning', 0, 3, 84, 112, 2600, null, null, 0, 1, 1],
      ['Snagging and handover', 1, 4, 104, 120, 1200, null, null, 0, 1, 1]
    ],
    miles: [['Roof watertight', 5], ['Permanent power on', 64], ['Handover', 120]],
    cost: [['Structural steel', 1180, 1165, 1040], ['Concrete and civil', 960, 905, 610], ['Mechanical', 740, 512, 190], ['Electrical', 690, 455, 120], ['Finishes and doors', 520, 210, 35]],
    risks: [
      ['Delay', 'Roof sheeting is slowed by afternoon wind', 4, 4, 'Site manager', 'Start sheeting at 05:00 and add a second lifting gang'],
      ['Risk', 'Floor slab cannot start until the roof is watertight', 4, 5, 'Planning engineer', 'Release the slab in three bays, starting from the north end'],
      ['Issue', 'Cladding colour is not approved', 3, 3, 'Project engineer', 'Client meeting booked, sample panel is on site'],
      ['Risk', 'Dock levellers have a 12-week delivery', 2, 4, 'Procurement', 'Order placed, factory inspection to be booked']
    ]
  },
  {
    id: 'clinic', code: 'PC', name: 'Palm Ridge Clinic', sub: 'Two-storey clinic, fit-out stage',
    areas: ['Ground floor', 'First floor', 'Plant room'],
    acts: [
      ['Foundations and ground slab', 0, 0, -195, -150, 6800, -195, -151, 100, 0.98, 1],
      ['Ground floor frame', 0, 0, -152, -118, 7400, -152, -120, 100, 0.97, 1],
      ['First floor frame', 1, 0, -120, -86, 7100, -121, -89, 100, 0.99, 1],
      ['Ground floor block walls', 0, 0, -92, -60, 4300, -92, -62, 100, 1.02, 0],
      ['First floor block walls', 1, 0, -72, -42, 4100, -74, -44, 100, 1, 0],
      ['Roof waterproofing', 1, 4, -84, -60, 1900, -86, -63, 100, 0.95, 1],
      ['Ground floor ducts and pipes', 0, 2, -62, -18, 5200, -64, -19, 100, 0.97, 1],
      ['First floor ducts and pipes', 1, 2, -44, 4, 5000, -46, null, 95, 0.98, 1],
      ['Plant room equipment', 2, 2, -36, 12, 4600, -38, null, 79, 0.99, 0],
      ['Ground floor wiring', 0, 3, -40, 2, 4400, -42, null, 97, 1.01, 0],
      ['First floor wiring', 1, 3, -22, 20, 4300, -24, null, 58, 0.98, 1],
      ['Ground floor ceilings', 0, 4, -16, 18, 3200, -17, null, 50, 0.96, 0],
      ['First floor ceilings', 1, 4, 6, 40, 3100, null, null, 0, 1, 1],
      ['Floor and wall finishes', 0, 4, 10, 56, 5400, null, null, 0, 1, 1],
      ['Medical gas piping', 2, 2, -8, 26, 2100, -8, null, 21, 1.04, 0],
      ['Commissioning', 2, 3, 44, 68, 2300, null, null, 0, 1, 1],
      ['Handover', 0, 4, 64, 76, 800, null, null, 0, 1, 1]
    ],
    miles: [['Plant room ready', 12], ['Medical gas test', 26], ['Handover', 76]],
    cost: [['Concrete and civil', 1240, 1240, 1236], ['Mechanical', 1130, 1090, 905], ['Electrical', 820, 798, 560], ['Finishes', 910, 640, 215], ['Medical equipment', 480, 455, 96]],
    risks: [
      ['Risk', 'Medical gas inspector has few free dates', 3, 4, 'Quality engineer', 'Hold two dates now and release one later'],
      ['Issue', 'Two ceiling drawings do not match the duct layout', 3, 2, 'Project engineer', 'Site sketch agreed, revised drawing expected this week'],
      ['Risk', 'Floor tiles arrive in two batches', 2, 2, 'Procurement', 'Keep the same batch for each floor']
    ]
  },
  {
    id: 'solar', code: 'DS', name: 'Dune Valley Solar', sub: 'Two solar blocks and a substation',
    areas: ['Block A', 'Block B', 'Substation'],
    acts: [
      ['Access road and fence', 0, 0, -85, -60, 3200, -85, -56, 100, 0.95, 0],
      ['Block A ground levelling', 0, 0, -74, -46, 4800, -72, -38, 100, 0.94, 1],
      ['Block A piles', 0, 1, -52, -14, 6200, -42, null, 82, 0.92, 1],
      ['Block B ground levelling', 1, 0, -48, -18, 4600, -36, null, 88, 0.96, 0],
      ['Substation foundations', 2, 0, -40, -8, 3900, -34, null, 84, 0.97, 1],
      ['Block A module tables', 0, 1, -26, 18, 6900, -12, null, 26, 0.93, 1],
      ['Block B piles', 1, 1, -12, 26, 6100, -3, null, 6, 0.95, 0],
      ['Substation building', 2, 0, -4, 36, 4200, null, null, 0, 1, 0],
      ['Block A modules', 0, 3, 4, 48, 7800, null, null, 0, 1, 1],
      ['Block B module tables', 1, 1, 20, 62, 6800, null, null, 0, 1, 0],
      ['Substation switchgear', 2, 3, 34, 72, 3600, null, null, 0, 1, 1],
      ['Block B modules', 1, 3, 46, 92, 7600, null, null, 0, 1, 1],
      ['DC cables', 0, 3, 38, 98, 6400, null, null, 0, 1, 0],
      ['Grid connection', 2, 3, 92, 118, 2800, null, null, 0, 1, 1],
      ['Performance test', 2, 3, 116, 140, 1500, null, null, 0, 1, 1]
    ],
    miles: [['Block A piles complete', -14], ['Modules on site', 4], ['Grid connection', 118], ['Handover', 140]],
    cost: [['Solar modules', 2950, 2950, 885], ['Steel and piles', 1480, 1390, 760], ['Civil works', 870, 700, 512], ['Electrical and grid', 1620, 760, 90]],
    risks: [
      ['Delay', 'Hard ground slows the Block A piles', 5, 4, 'Site manager', 'Pre-drill the hard zone and bring a second rig'],
      ['Risk', 'Grid connection date is not confirmed', 3, 5, 'Project manager', 'Written request sent, weekly call with the grid company'],
      ['Risk', 'Sandstorms stop lifting work', 3, 3, 'HSE officer', 'Daily forecast check, indoor work ready as backup'],
      ['Issue', 'Module storage area is not level', 2, 3, 'Site engineer', 'Grader booked for two days']
    ]
  }
];
/* [project, title, kind, due in days] */
const TASKS = [
  ['warehouse', 'Submit the method statement for the floor slab', 'Document', -4],
  ['warehouse', 'Book the second mobile crane', 'Request', -1],
  ['warehouse', 'Friday overtime request, 14 people', 'Overtime', 1],
  ['warehouse', 'Weekly client meeting', 'Meeting', 2],
  ['warehouse', 'Cladding sample approval', 'Document', 3],
  ['clinic', 'Invoice 7 to the client', 'Invoice', 2],
  ['clinic', 'Call the medical gas inspector', 'Task', 0],
  ['clinic', 'Close 6 snags on the ground floor', 'Quality', 9],
  ['solar', 'Delay notice for hard ground', 'Letter', -2],
  ['solar', 'Order the pre-drill rig', 'Request', 0],
  ['solar', 'Module delivery, trucks 1 to 8', 'Delivery', 4],
  ['solar', 'Monthly progress report', 'Report', 6]
];
