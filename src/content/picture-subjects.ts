/**
 * People and places the news names often, each with the Wikipedia article whose lead photograph shows it.
 * scripts/snapshot-pictures.ts saves the photographs with their credits. They are file photographs: they show who or
 * what a headline names, never the event itself, and every page that uses one says so.
 */
export interface PictureSubject {
  /** Wikipedia article. */
  wiki: string;
  /** Words in a headline that can only mean this subject. Left out, the article's own title is used. */
  names?: string[];
}
const s = (wiki: string, ...names: string[]): PictureSubject => ({ wiki, ...(names.length ? { names } : {}) });

export const pictureSubjects: PictureSubject[] = [
  // People. A surname stands alone only where nobody else in the news shares it.
  s("Donald Trump", "Trump"), s("JD Vance", "Vance"), s("Marco Rubio", "Rubio"), s("Pete Hegseth", "Hegseth"), s("Scott Bessent", "Bessent"), s("Howard Lutnick", "Lutnick"), s("Pam Bondi", "Bondi"),
  s("Kash Patel", "Kash Patel"), s("Robert F. Kennedy Jr.", "RFK Jr", "Robert F. Kennedy Jr", "Kennedy Jr"), s("Tulsi Gabbard", "Gabbard"), s("Kristi Noem", "Noem"), s("Steve Witkoff", "Witkoff"), s("Jared Kushner", "Kushner"), s("Melania Trump", "Melania", "first lady Melania"),
  s("Joe Biden", "Biden"), s("Kamala Harris", "Kamala Harris"), s("Barack Obama", "Obama"), s("Gavin Newsom", "Newsom"), s("Hakeem Jeffries", "Jeffries"), s("Chuck Schumer", "Schumer"), s("John Thune", "Thune"), s("Bernie Sanders", "Bernie Sanders"), s("Alexandria Ocasio-Cortez", "Ocasio-Cortez", "AOC"),
  s("Zohran Mamdani", "Mamdani"), s("Tucker Carlson", "Tucker Carlson"), s("Marjorie Taylor Greene", "Marjorie Taylor Greene"), s("Karl Rove", "Rove"), s("Jerome Powell", "Jerome Powell"), s("Kevin Warsh", "Warsh"),
  s("Elon Musk", "Musk"), s("Sam Altman", "Altman"), s("Mark Zuckerberg", "Zuckerberg"), s("Jensen Huang", "Jensen Huang"), s("Jeff Bezos", "Bezos"), s("Tim Cook", "Tim Cook"), s("Bill Gates", "Bill Gates"),
  s("Vladimir Putin", "Putin"), s("Volodymyr Zelenskyy", "Zelenskyy", "Zelensky", "Zelenskiy"), s("Sergey Lavrov", "Lavrov"), s("Xi Jinping", "Xi Jinping", "Xi"), s("Wang Yi", "Wang Yi"), s("Narendra Modi", "Modi"), s("Benjamin Netanyahu", "Netanyahu"), s("Mahmoud Abbas", "Mahmoud Abbas"),
  s("Emmanuel Macron", "Macron"), s("Keir Starmer", "Starmer"), s("Nigel Farage", "Farage"), s("Friedrich Merz", "Merz"), s("Giorgia Meloni", "Meloni"), s("Pedro Sánchez", "Pedro Sánchez", "Pedro Sanchez"), s("Donald Tusk", "Tusk"), s("Viktor Orbán", "Orbán", "Orban"), s("Péter Magyar", "Péter Magyar", "Peter Magyar"), s("Ursula von der Leyen", "von der Leyen"), s("Kaja Kallas", "Kallas"), s("Mark Rutte", "Rutte"),
  s("Recep Tayyip Erdoğan", "Erdogan", "Erdoğan"), s("Mohammed bin Salman", "Mohammed bin Salman", "bin Salman"), s("Masoud Pezeshkian", "Pezeshkian"), s("Abbas Araghchi", "Araghchi"), s("Ahmed al-Sharaa", "al-Sharaa", "Sharaa"), s("Abdel Fattah el-Sisi", "Sisi", "el-Sisi"),
  s("Mark Carney", "Carney"), s("Claudia Sheinbaum", "Sheinbaum"), s("Luiz Inácio Lula da Silva", "Lula"), s("Jair Bolsonaro", "Bolsonaro"), s("Javier Milei", "Milei"), s("Nicolás Maduro", "Maduro"), s("Delcy Rodríguez", "Delcy Rodríguez", "Delcy Rodriguez"), s("María Corina Machado", "Machado"), s("Miguel Díaz-Canel", "Díaz-Canel", "Diaz-Canel"), s("Gustavo Petro", "Gustavo Petro"),
  s("Anthony Albanese", "Albanese"), s("Sanae Takaichi", "Takaichi"), s("Lee Jae-myung", "Lee Jae-myung", "Lee Jae Myung"), s("Kim Jong Un", "Kim Jong Un", "Kim Jong-un"), s("Cyril Ramaphosa", "Ramaphosa"), s("Bola Tinubu", "Tinubu"), s("William Ruto", "Ruto"), s("Paul Kagame", "Kagame"), s("Félix Tshisekedi", "Tshisekedi"), s("Abiy Ahmed", "Abiy"),
  s("Sheikh Hasina", "Hasina"), s("Muhammad Yunus", "Yunus"), s("Tarique Rahman", "Tarique Rahman"), s("Shehbaz Sharif", "Shehbaz Sharif"), s("Imran Khan", "Imran Khan"), s("Aung San Suu Kyi", "Suu Kyi"), s("Pope Leo XIV", "Pope Leo"), s("António Guterres", "Guterres"), s("Rafael Grossi", "Grossi"), s("Tedros Adhanom Ghebreyesus", "Tedros"),
  s("Charles III", "King Charles"), s("William, Prince of Wales", "Prince William"), s("Prince Harry, Duke of Sussex", "Prince Harry"), s("Taylor Swift", "Taylor Swift"),

  // Institutions and places, shown by their buildings.
  s("White House", "White House", "Oval Office"), s("United States Capitol", "Congress", "Senate", "Capitol", "House Democrat", "House Democrats", "House Republicans", "House GOP"), s("United States Supreme Court Building", "Supreme Court", "SCOTUS"), s("The Pentagon", "Pentagon", "Department of War", "Defense Department"),
  s("Robert F. Kennedy Department of Justice Building", "DOJ", "Justice Department", "Department of Justice"), s("J. Edgar Hoover Building", "FBI"), s("Marriner S. Eccles Federal Reserve Board Building", "Federal Reserve", "the Fed"), s("James V. Forrestal Building", "Energy Department", "Department of Energy"), s("Treasury Building (Washington, D.C.)", "Treasury Department", "US Treasury"),
  s("Harry S Truman Building", "State Department"), s("Mar-a-Lago", "Mar-a-Lago"), s("New York Stock Exchange Building", "Wall Street"), s("National Institutes of Health", "NIH"), s("Centers for Disease Control and Prevention", "CDC"),
  s("Headquarters of the United Nations", "United Nations", "UN Security Council", "UN chief", "UN General Assembly"), s("Berlaymont building", "European Commission"), s("Seat of the European Central Bank", "European Central Bank", "ECB"), s("Peace Palace", "International Court of Justice", "ICJ"), s("NATO headquarters", "NATO"),
  s("Moscow Kremlin", "Kremlin"), s("Palace of Westminster", "House of Commons", "House of Lords"), s("10 Downing Street", "Downing Street"), s("Reichstag building", "Bundestag"), s("Élysée Palace", "Élysée"), s("National Diet Building", "Japanese parliament"),
  s("Zaporizhzhia Nuclear Power Plant", "Zaporizhzhia nuclear"), s("Strait of Hormuz", "Hormuz"), s("Suez Canal", "Suez Canal"), s("Panama Canal", "Panama Canal"), s("Khan Yunis", "Khan Younis"),
  s("International Space Station", "International Space Station", "space station"), s("James Webb Space Telescope", "Webb telescope", "James Webb"), s("Hubble Space Telescope", "Hubble telescope", "Hubble Space Telescope"), s("Space Launch System", "Artemis II", "Artemis III", "Artemis mission", "Artemis program", "Artemis rocket"), s("SpaceX Starship", "Starship"), s("Falcon 9", "Falcon 9"), s("SpaceX Starbase", "SpaceX"), s("Starlink", "Starlink"),
  s("Mars", "on Mars", "to Mars", "Mars rover", "Mars mission"), s("Moon", "on the moon", "to the moon", "lunar surface", "lunar mission"), s("Great Barrier Reef", "Great Barrier Reef"), s("Amazon rainforest", "Amazon rainforest"), s("Large Hadron Collider", "CERN", "Hadron Collider"),
];

/**
 * Leaders' photographs that are not used. Every other saved photograph was looked at on 2026-12-25. Nothing with the
 * first one confirms who it shows, and the rest could not be downloaded to look at.
 */
export const doubtfulPictures = ["Horta Inta-A Na Man", "Christian Stocker", "José Maria Neves", "Mahamat Déby", "Anatole Collinet Makosso", "Mishal Al-Ahmad Al-Jaber Al-Sabah", "Daniel Chapo", "Ali Lamine Zeine"];

/**
 * Leaders whose surname alone may bring up their photograph, and then only in a report on their own country. Everyone
 * else needs their full name in the headline: a surname such as Friday, Hassan or Martin is too common to trust.
 */
export const leaderSurnames = ["Mitsotakis", "Bukele", "Noboa", "Frederiksen", "Lecornu", "Pashinyan", "Aliyev", "Tebboune", "Plenković", "Babiš", "Fico", "Kristersson", "Orpo", "Støre", "Prabowo", "Subianto", "Khamenei", "Eisenkot", "Kurti", "Tokayev", "Japarov", "Mickoski", "Mulino", "Fujimori", "Mishustin", "Kagame", "Dissanayake", "Rahmon", "Anutin", "Museveni", "Mirziyoyev", "Hichilema", "Mnangagwa", "Mahama", "Ouattara", "Boakai", "Dbeibeh", "Muizzu", "Luxon", "Marape", "Rabuka", "Kobakhidze", "Radev", "Kast", "Abinader", "Arévalo", "Asfura", "Traoré", "Doumbouya", "Goita", "Tiani", "Lourenço", "Mutharika", "Jetten", "Orsi", "Burnham"];
