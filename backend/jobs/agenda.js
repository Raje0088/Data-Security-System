const Agenda = require("agenda");

  const agenda = new Agenda(
    {
      db: {
      address: process.env.MONGODB_URL,
        collection: "agendaJobs",
        options: {
          serverSelectionTimeoutMS: 20000,
          connectTimeoutMS: 15000,
          family: 4,
        },
      },
      processEvery: "1 second",
    defaultLockLifetime: 300000,
},
  (err) => {
    if (err) {
      agenda.isConnected = false;
      console.error(
        "Agenda MongoDB connection error (non-fatal):",
        err?.message || err
      );
      return;
    }
    agenda.isConnected = true;
  }
);

agenda.isConnected = false;

agenda.on("ready", () => {
  agenda.isConnected = true;
  console.log("Agenda job scheduler ready");
});

agenda.on("error", (err) => {
  console.error("Agenda error (non-fatal):", err?.message || err);
});

module.exports = agenda; 