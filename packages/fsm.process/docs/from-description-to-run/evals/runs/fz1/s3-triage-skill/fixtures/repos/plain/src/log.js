const readings = process.argv.slice(2).map(Number);
console.log(readings.reduce((sum, n) => sum + n, 0) / readings.length);
