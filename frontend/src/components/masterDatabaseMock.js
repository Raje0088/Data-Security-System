const RAW_MASTER_GEO_DATA = [
  {
    id: "IN",
    name: "India",
    code: "IN",
    states: [
      {
        id: "IN-MH",
        name: "Maharashtra",
        districts: [
          {
            id: "IN-MH-PUN",
            name: "Pune",
            cities: [
              { id: "411001", name: "Pune Camp", pincode: "411001", clientCount: 142, userCount: 14 },
              { id: "411038", name: "Kothrud", pincode: "411038", clientCount: 196, userCount: 18 },
              { id: "411057", name: "Hinjewadi", pincode: "411057", clientCount: 118, userCount: 11 },
              { id: "411014", name: "Viman Nagar", pincode: "411014", clientCount: 89, userCount: 9 },
              { id: "411028", name: "Hadapsar", pincode: "411028", clientCount: 134, userCount: 12 },
            ],
          },
          {
            id: "IN-MH-MUM",
            name: "Mumbai",
            cities: [
              { id: "400053", name: "Andheri West", pincode: "400053", clientCount: 230, userCount: 22 },
              { id: "400001", name: "Fort", pincode: "400001", clientCount: 164, userCount: 15 },
              { id: "400050", name: "Bandra West", pincode: "400050", clientCount: 148, userCount: 13 },
              { id: "400076", name: "Powai", pincode: "400076", clientCount: 112, userCount: 10 },
            ],
          },
          {
            id: "IN-MH-NSK",
            name: "Nashik",
            cities: [
              { id: "422001", name: "Nashik City", pincode: "422001", clientCount: 95, userCount: 8 },
              { id: "422009", name: "Indira Nagar", pincode: "422009", clientCount: 68, userCount: 6 },
              { id: "422101", name: "Nashik Road", pincode: "422101", clientCount: 54, userCount: 5 },
            ],
          },
          {
            id: "IN-MH-NGP",
            name: "Nagpur",
            cities: [
              { id: "440001", name: "Sitabuldi", pincode: "440001", clientCount: 108, userCount: 9 },
              { id: "440010", name: "Dharampeth", pincode: "440010", clientCount: 77, userCount: 7 },
            ],
          },
        ],
      },
      {
        id: "IN-GJ",
        name: "Gujarat",
        districts: [
          {
            id: "IN-GJ-AMD",
            name: "Ahmedabad",
            cities: [
              { id: "380009", name: "Navrangpura", pincode: "380009", clientCount: 155, userCount: 14 },
              { id: "380015", name: "Satellite", pincode: "380015", clientCount: 128, userCount: 11 },
              { id: "380054", name: "Thaltej", pincode: "380054", clientCount: 94, userCount: 8 },
            ],
          },
          {
            id: "IN-GJ-SRT",
            name: "Surat",
            cities: [
              { id: "395007", name: "Vesu", pincode: "395007", clientCount: 140, userCount: 12 },
              { id: "395002", name: "Ring Road", pincode: "395002", clientCount: 116, userCount: 10 },
            ],
          },
          {
            id: "IN-GJ-VAD",
            name: "Vadodara",
            cities: [
              { id: "390007", name: "Alkapuri", pincode: "390007", clientCount: 88, userCount: 7 },
              { id: "390020", name: "Akota", pincode: "390020", clientCount: 61, userCount: 5 },
            ],
          },
        ],
      },
      {
        id: "IN-KA",
        name: "Karnataka",
        districts: [
          {
            id: "IN-KA-BLR",
            name: "Bengaluru Urban",
            cities: [
              { id: "560034", name: "Koramangala", pincode: "560034", clientCount: 185, userCount: 17 },
              { id: "560038", name: "Indiranagar", pincode: "560038", clientCount: 146, userCount: 13 },
              { id: "560066", name: "Whitefield", pincode: "560066", clientCount: 122, userCount: 11 },
            ],
          },
          {
            id: "IN-KA-MYS",
            name: "Mysuru",
            cities: [
              { id: "570001", name: "Mysuru Central", pincode: "570001", clientCount: 74, userCount: 6 },
              { id: "570023", name: "Kuvempunagar", pincode: "570023", clientCount: 52, userCount: 4 },
            ],
          },
        ],
      },
      {
        id: "IN-DL",
        name: "Delhi",
        districts: [
          {
            id: "IN-DL-NEW",
            name: "New Delhi",
            cities: [
              { id: "110001", name: "Connaught Place", pincode: "110001", clientCount: 168, userCount: 16 },
              { id: "110019", name: "Nehru Place", pincode: "110019", clientCount: 132, userCount: 12 },
            ],
          },
          {
            id: "IN-DL-SOU",
            name: "South Delhi",
            cities: [
              { id: "110016", name: "Hauz Khas", pincode: "110016", clientCount: 104, userCount: 9 },
              { id: "110048", name: "Greater Kailash", pincode: "110048", clientCount: 92, userCount: 8 },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "AE",
    name: "United Arab Emirates",
    code: "AE",
    states: [
      {
        id: "AE-DU",
        name: "Dubai",
        districts: [
          {
            id: "AE-DU-BUR",
            name: "Bur Dubai",
            cities: [
              { id: "00001", name: "Al Mankhool", pincode: "00001", clientCount: 84, userCount: 7 },
              { id: "00002", name: "Meena Bazaar", pincode: "00002", clientCount: 63, userCount: 5 },
            ],
          },
          {
            id: "AE-DU-DER",
            name: "Deira",
            cities: [
              { id: "00003", name: "Al Rigga", pincode: "00003", clientCount: 57, userCount: 4 },
            ],
          },
        ],
      },
      {
        id: "AE-AZ",
        name: "Abu Dhabi",
        districts: [
          {
            id: "AE-AZ-CEN",
            name: "Abu Dhabi Central",
            cities: [
              { id: "00004", name: "Al Maryah Island", pincode: "00004", clientCount: 49, userCount: 4 },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "NP",
    name: "Nepal",
    code: "NP",
    states: [
      {
        id: "NP-BAG",
        name: "Bagmati",
        districts: [
          {
            id: "NP-BAG-KTM",
            name: "Kathmandu",
            cities: [
              { id: "44600", name: "Kathmandu Metro", pincode: "44600", clientCount: 76, userCount: 6 },
              { id: "44602", name: "Lazimpat", pincode: "44602", clientCount: 41, userCount: 3 },
            ],
          },
        ],
      },
    ],
  },
];

function sumCounts(items) {
  return items.reduce(
    (acc, item) => ({
      clientCount: acc.clientCount + (item.clientCount || 0),
      userCount: acc.userCount + (item.userCount || 0),
    }),
    { clientCount: 0, userCount: 0 }
  );
}

/**
 * Rolls up clientCount and userCount from cities -> districts -> states -> countries
 * so every node in the tree reflects accurate aggregated totals.
 */
export function buildMasterGeoTree() {
  return RAW_MASTER_GEO_DATA.map((country) => {
    const states = country.states.map((state) => {
      const districts = state.districts.map((district) => ({
        ...district,
        ...sumCounts(district.cities),
      }));
      return {
        ...state,
        districts,
        ...sumCounts(districts),
      };
    });

    return {
      ...country,
      states,
      ...sumCounts(states),
    };
  });
}
