const parcelEvents = require('../events/parcelEvents');

parcelEvents.on('parcel-booked', async ({ trackingId, destinationCity, email }) => {
  try {
    console.log(
      `[NOTIFY] start [${new Date().toISOString()}] Sending notification for ${trackingId} (${destinationCity}) to ${email || 'customer'}`
    );
    await new Promise((resolve) => setTimeout(resolve, 2000));
    console.log(
      `[NOTIFY] done [${new Date().toISOString()}] Notification sent for ${trackingId}`
    );
  } catch (err) {
    console.error(`[NOTIFY] error [${new Date().toISOString()}] ${err.message}`);
  }
});

parcelEvents.on('error', (err) => {
  console.error(`[NOTIFY] emitter error: ${err.message}`);
});
