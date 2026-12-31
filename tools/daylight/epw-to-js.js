// קובץ EPW -> data/ramla-climate.js, כדי שהדף יטען אותו גם כקובץ מקומי.
// שימוש: node tools/daylight/epw-to-js.js <קובץ.epw>
'use strict';
const fs = require('fs'), path = require('path');
require('../../js/daylight/annual.js');

const climate = globalThis.DL.annual.parseEPW(fs.readFileSync(process.argv[2], 'utf8'));
climate.source = 'Data and calculations based on PVGIS – © European Union, Joint Research Centre';
const out = path.join(__dirname, '..', '..', 'data', 'ramla-climate.js');
fs.writeFileSync(out, `// ${climate.source}\nwindow.DL = window.DL || {};\nwindow.DL.climate = ${JSON.stringify(climate)};\n`);
console.log(`${climate.rows.length} hours, lat ${climate.lat}, lon ${climate.lon}, tz ${climate.tz}, estimated illuminance values: ${climate.estimated}`);
