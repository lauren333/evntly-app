export const formatEventSource = (source) => {
  const sourceNames = {
    ticketmaster: "Ticketmaster",
    nyc_gov: "NYC.gov",
    seatgeek: "SeatGeek",
    ayuntamiento: "Ayuntamiento",
  };

  return sourceNames[source?.toLowerCase()] || source;
};