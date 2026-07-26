const fs = require("fs");
const path = require("path");

async function testFamily() {
  try {
    // Update these paths if your seed files are elsewhere
    const aditya = JSON.parse(
      fs.readFileSync(
        path.join(__dirname, "../client/public/seed/aditya-sms.json"),
        "utf8"
      )
    );

    const mom = JSON.parse(
      fs.readFileSync(
        path.join(__dirname, "../client/public/seed/mom-sms.json"),
        "utf8"
      )
    );

    const dad = JSON.parse(
      fs.readFileSync(
        path.join(__dirname, "../client/public/seed/dad-sms.json"),
        "utf8"
      )
    );

    const body = {
      members: [
        {
          name: aditya.aditya.display_name,
          transactions: aditya.aditya.transactions,
        },
        {
          name: mom.mom.display_name,
          transactions: mom.mom.transactions,
        },
        {
          name: dad.dad.display_name,
          transactions: dad.dad.transactions,
        },
      ],
    };

    const response = await fetch("http://localhost:4000/api/family", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    const result = await response.json();

    console.log(JSON.stringify(result, null, 2));
  } catch (err) {
    console.error(err);
  }
}

testFamily();