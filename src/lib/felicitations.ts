import { PM_VISIT_2026 } from "@/lib/pm-visit-2026";

export interface Felicitation {
  src: string;
  caption: string;
}

// Felicitations & notable-visitor photographs, extracted from the legacy
// arogyadhama.com gallery (newest first: the PM's 2026 visit leads).
// Images live in /public/felicitations/.
export const FELICITATIONS: Felicitation[] = [
  ...PM_VISIT_2026,
  { src: "/felicitations/01.png", caption: "2017 – Dr. K Kasturirangan, Former Chairman of ISRO" },
  { src: "/felicitations/02.png", caption: "2017 – Guru Gaurava Samarpanam, Pujya Baba Ramdevji" },
  { src: "/felicitations/03.png", caption: "2016 – Shri K E Ramesh Kumar, Health & Family Welfare Minister, GoK" },
  { src: "/felicitations/04.png", caption: "2016 – Sadguru Jaggi Vasudev during 21st INCOFYRA" },
  { src: "/felicitations/05.jpg", caption: "2016 – Padma Shri to Dr. H R Nagendra, Head of the Institution" },
  { src: "/felicitations/06.png", caption: "Inaugural Ceremony of 21st INCOFYRA in Prashanti" },
  { src: "/felicitations/07.png", caption: "2017 – Sri Sri Ravishankar Guruji in Anvesana Research Laboratories" },
  { src: "/felicitations/08.png", caption: "Jagatguru Swami Amrut Suryananda Ji Maharaj of Portugal" },
  { src: "/felicitations/09.webp", caption: "Felicitation to Dr. Mahesh Sharma, Union Minister" },
  { src: "/felicitations/10.png", caption: "Didi Janki, Spiritual Head of Brahma Kumaris at Arogyadhama" },
  { src: "/felicitations/11.png", caption: "2016 – 882nd Birth Anniversary Celebration of Basaveshwara in London" },
  { src: "/felicitations/12.webp", caption: "2015 – Rajasthan Chief Minister, Ms. Vasundhara Raje" },
  { src: "/felicitations/13.png", caption: "2015 – Himachal Pradesh Chief Minister, Shri Virbhadra Singh" },
  { src: "/felicitations/14.png", caption: "2015 – Haryana Chief Minister, Shri Manohar Lal Khattar" },
  { src: "/felicitations/15.png", caption: "2015 – Global Peace Award to Dr. H R Nagendra by World Peace Council" },
  { src: "/felicitations/16.png", caption: "2015 – Colonel Rajyavardhan Singh Rathore, Union Sports Minister" },
  { src: "/felicitations/17.png", caption: "2014 – Union AYUSH Minister, Shri Shripad Yesso Naik" },
  { src: "/felicitations/18.png", caption: "2014 – Ms. Tulsi Gabbard, US Representative, in Prashanti" },
  { src: "/felicitations/19.webp", caption: "Inauguration of Anvesana by Dr. Harsh Vardhan Ji, Union Minister" },
  { src: "/felicitations/20.png", caption: "2014 – Felicitation to Sarsanghchalak of RSS, Shri Mohanji Bhagwat" },
  { src: "/felicitations/21.png", caption: "2013 – Delhi Chief Minister, Ms. Sheila Dixit" },
  { src: "/felicitations/22.jpg", caption: "2011 – Dr. BKS Iyengar & Shri D V Sadanand Gowda, Chief Minister of Karnataka" },
  { src: "/felicitations/23.webp", caption: "Inauguration of Tyaga Men's Hostel by Shri B S Yeddyurappa Ji" },
  { src: "/felicitations/24.png", caption: "Arogyadhama Boards" },
  { src: "/felicitations/25.png", caption: "2019 – Kannada Rajyotsava Award to Dr. R Nagarathna" },
  { src: "/felicitations/26.png", caption: "2019 – Hon'ble President of India, Shri Ram Nath Kovind, in Prashanti" },
  { src: "/felicitations/27.png", caption: "2017 – Sri Sri Ravishankar Guruji during Shanti Yoga Peetharohanam" },
  { src: "/felicitations/28.png", caption: "2017 – Shri Ratan Tata in Mumbai" },
  { src: "/felicitations/29.png", caption: "2017 – Karnataka Chief Minister, Shri Siddaramaiah" },
  { src: "/felicitations/30.png", caption: "2017 – Kalayoga Peetharohanam of Dr. Sonal Mansingh" },
  { src: "/felicitations/31.webp", caption: "2017 – Felicitation to Shri Bhaiyyaji Sarkaryvaaha, RSS" },
];
