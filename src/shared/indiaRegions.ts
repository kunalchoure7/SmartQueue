import type { CountryNode, StateNode } from './types.ts';

interface RawCity {
  name: string;
  lat: number;
  lng: number;
  localities: string[];
}

interface RawDistrict {
  name: string;
  cities: RawCity[];
}

interface RawState {
  name: string;
  type: 'state' | 'union_territory';
  districts: RawDistrict[];
}

function slug(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

const RAW_INDIA_STATES: RawState[] = [
  // 28 Indian States
  {
    name: 'Andhra Pradesh',
    type: 'state',
    districts: [
      { name: 'Visakhapatnam', cities: [{ name: 'Visakhapatnam', lat: 17.6868, lng: 83.2185, localities: ['MVP Colony', 'Dwaraka Nagar', 'Madhurawada', 'Gajuwaka'] }] },
      { name: 'NTR (Vijayawada)', cities: [{ name: 'Vijayawada', lat: 16.5062, lng: 80.648, localities: ['Benz Circle', 'MG Road', 'Patamata', 'Governorpet'] }] },
      { name: 'Guntur', cities: [{ name: 'Guntur', lat: 16.3067, lng: 80.4365, localities: ['Brodipet', 'Arundelpet', 'Lakshmipuram'] }] },
      { name: 'Tirupati', cities: [{ name: 'Tirupati', lat: 13.6288, lng: 79.4192, localities: ['KT Road', 'Tiruchanoor', 'Alipiri'] }] },
      { name: 'Kurnool', cities: [{ name: 'Kurnool', lat: 15.8281, lng: 78.0373, localities: ['C Camp', 'Budhawarpet', 'Nandyal Road'] }] },
    ],
  },
  {
    name: 'Arunachal Pradesh',
    type: 'state',
    districts: [
      { name: 'Papum Pare', cities: [{ name: 'Itanagar', lat: 27.0844, lng: 93.6053, localities: ['Ganga Market', 'Naharlagun', 'Zero Point'] }] },
      { name: 'Tawang', cities: [{ name: 'Tawang', lat: 27.5861, lng: 91.8594, localities: ['Old Market', 'Nehru Market'] }] },
      { name: 'East Siang', cities: [{ name: 'Pasighat', lat: 28.066, lng: 95.3263, localities: ['Gandhi Chowk', 'Balek'] }] },
    ],
  },
  {
    name: 'Assam',
    type: 'state',
    districts: [
      { name: 'Kamrup Metropolitan', cities: [{ name: 'Guwahati', lat: 26.1445, lng: 91.7362, localities: ['Dispur', 'GS Road', 'Paltan Bazar', 'Six Mile'] }] },
      { name: 'Dibrugarh', cities: [{ name: 'Dibrugarh', lat: 27.4728, lng: 94.912, localities: ['Chowkidinghee', 'Mancotta Road', 'Graham Bazar'] }] },
      { name: 'Cachar', cities: [{ name: 'Silchar', lat: 24.8333, lng: 92.7789, localities: ['Central Road', 'Meherpur', 'Tarapur'] }] },
      { name: 'Jorhat', cities: [{ name: 'Jorhat', lat: 26.7509, lng: 94.2037, localities: ['Gar-Ali', 'AT Road'] }] },
    ],
  },
  {
    name: 'Bihar',
    type: 'state',
    districts: [
      { name: 'Patna', cities: [{ name: 'Patna', lat: 25.5941, lng: 85.1376, localities: ['Boring Road', 'Kankarbagh', 'Bailey Road', 'Fraser Road'] }] },
      { name: 'Gaya', cities: [{ name: 'Gaya', lat: 24.7914, lng: 85.0002, localities: ['Civil Lines', 'AP Colony', 'Bodh Gaya Road'] }] },
      { name: 'Muzaffarpur', cities: [{ name: 'Muzaffarpur', lat: 26.1197, lng: 85.391, localities: ['Mithanpura', 'Motijheel', 'Kalyani'] }] },
      { name: 'Bhagalpur', cities: [{ name: 'Bhagalpur', lat: 25.2425, lng: 86.9842, localities: ['Tilkamanjhi', 'Adampur', 'Khalifabagh'] }] },
    ],
  },
  {
    name: 'Chhattisgarh',
    type: 'state',
    districts: [
      { name: 'Raipur', cities: [{ name: 'Raipur', lat: 21.2514, lng: 81.6296, localities: ['Shankar Nagar', 'Civil Lines', 'Pandri', 'Telibandha'] }] },
      { name: 'Bilaspur', cities: [{ name: 'Bilaspur', lat: 22.0797, lng: 82.1409, localities: ['Vyapar Vihar', 'Nehru Nagar', 'Link Road'] }] },
      { name: 'Durg', cities: [{ name: 'Bhilai', lat: 21.1938, lng: 81.3509, localities: ['Civic Centre', 'Supela', 'Nehru Nagar'] }] },
    ],
  },
  {
    name: 'Goa',
    type: 'state',
    districts: [
      { name: 'North Goa', cities: [{ name: 'Panaji', lat: 15.4909, lng: 73.8278, localities: ['Miramar', 'Altinho', 'Patto', 'Mapusa'] }] },
      { name: 'South Goa', cities: [{ name: 'Margao', lat: 15.2832, lng: 73.9862, localities: ['Fatorda', 'Comba', 'Vasco da Gama'] }] },
    ],
  },
  {
    name: 'Gujarat',
    type: 'state',
    districts: [
      { name: 'Ahmedabad', cities: [{ name: 'Ahmedabad', lat: 23.0225, lng: 72.5714, localities: ['Navrangpura', 'Satellite', 'SG Highway', 'Maninagar'] }] },
      { name: 'Surat', cities: [{ name: 'Surat', lat: 21.1702, lng: 72.8311, localities: ['Adajan', 'Vesu', 'Athwa Lines', 'Varachha'] }] },
      { name: 'Vadodara', cities: [{ name: 'Vadodara', lat: 22.3072, lng: 73.1812, localities: ['Alkapuri', 'Fatehgunj', 'Sayajigunj'] }] },
      { name: 'Rajkot', cities: [{ name: 'Rajkot', lat: 22.3039, lng: 70.8022, localities: ['Kalawad Road', 'Race Course', 'University Road'] }] },
      { name: 'Gandhinagar', cities: [{ name: 'Gandhinagar', lat: 23.2156, lng: 72.6369, localities: ['Sector 11', 'Sector 21', 'Infocity'] }] },
    ],
  },
  {
    name: 'Haryana',
    type: 'state',
    districts: [
      { name: 'Gurugram', cities: [{ name: 'Gurugram', lat: 28.4595, lng: 77.0266, localities: ['DLF Phase 3', 'Sector 29', 'Sohna Road', 'MG Road'] }] },
      { name: 'Faridabad', cities: [{ name: 'Faridabad', lat: 28.4089, lng: 77.3178, localities: ['Sector 15', 'NIT Faridabad', 'Sector 21C'] }] },
      { name: 'Panchkula', cities: [{ name: 'Panchkula', lat: 30.6942, lng: 76.8606, localities: ['Sector 5', 'Sector 11', 'Sector 20'] }] },
      { name: 'Ambala', cities: [{ name: 'Ambala', lat: 30.3782, lng: 76.7767, localities: ['Ambala Cantt', 'Model Town'] }] },
    ],
  },
  {
    name: 'Himachal Pradesh',
    type: 'state',
    districts: [
      { name: 'Shimla', cities: [{ name: 'Shimla', lat: 31.1048, lng: 77.1734, localities: ['Mall Road', 'Sanjauli', 'Chotta Shimla', 'Kasumpti'] }] },
      { name: 'Kangra', cities: [{ name: 'Dharamshala', lat: 32.219, lng: 76.3234, localities: ['Kotwali Bazar', 'McLeod Ganj', 'Civil Lines'] }] },
      { name: 'Mandi', cities: [{ name: 'Mandi', lat: 31.7088, lng: 76.9318, localities: ['Seri Bazar', 'Indira Market'] }] },
    ],
  },
  {
    name: 'Jharkhand',
    type: 'state',
    districts: [
      { name: 'Ranchi', cities: [{ name: 'Ranchi', lat: 23.3441, lng: 85.3096, localities: ['Lalpur', 'Doranda', 'Kanke Road', 'Main Road'] }] },
      { name: 'East Singhbhum', cities: [{ name: 'Jamshedpur', lat: 22.8046, lng: 86.2029, localities: ['Bistupur', 'Sakchi', 'Kadma'] }] },
      { name: 'Dhanbad', cities: [{ name: 'Dhanbad', lat: 23.7957, lng: 86.4304, localities: ['Bank More', 'Hirapur', 'Saraidhela'] }] },
    ],
  },
  {
    name: 'Karnataka',
    type: 'state',
    districts: [
      { name: 'Bengaluru Urban', cities: [{ name: 'Bengaluru', lat: 12.9716, lng: 77.5946, localities: ['Indiranagar', 'Koramangala', 'Whitefield', 'Jayanagar', 'MG Road'] }] },
      { name: 'Mysuru', cities: [{ name: 'Mysuru', lat: 12.2958, lng: 76.6394, localities: ['Vijayanagar', 'Gokulam', 'Saraswathipuram'] }] },
      { name: 'Dakshina Kannada', cities: [{ name: 'Mangaluru', lat: 12.9141, lng: 74.856, localities: ['Hampankatta', 'Kadri', 'Bejai'] }] },
      { name: 'Dharwad', cities: [{ name: 'Hubballi-Dharwad', lat: 15.3647, lng: 75.124, localities: ['Vidyanagar', 'Keshwapur', 'Saptapur'] }] },
    ],
  },
  {
    name: 'Kerala',
    type: 'state',
    districts: [
      { name: 'Ernakulam', cities: [{ name: 'Kochi', lat: 9.9312, lng: 76.2673, localities: ['Edappally', 'MG Road', 'Kakkanad', 'Panampilly Nagar'] }] },
      { name: 'Thiruvananthapuram', cities: [{ name: 'Thiruvananthapuram', lat: 8.5241, lng: 76.9366, localities: ['Pattom', 'Technopark', 'Kowdiar', 'Statue'] }] },
      { name: 'Kozhikode', cities: [{ name: 'Kozhikode', lat: 11.2588, lng: 75.7804, localities: ['Mavoor Road', 'Nadakkavu', 'Palayam'] }] },
      { name: 'Thrissur', cities: [{ name: 'Thrissur', lat: 10.5276, lng: 76.2144, localities: ['Swaraj Round', 'Punkunnam'] }] },
    ],
  },
  {
    name: 'Madhya Pradesh',
    type: 'state',
    districts: [
      { name: 'Bhopal', cities: [{ name: 'Bhopal', lat: 23.2599, lng: 77.4126, localities: ['Arera Colony', 'MP Nagar', 'Kolar Road', 'Habibganj', 'TT Nagar'] }] },
      { name: 'Indore', cities: [{ name: 'Indore', lat: 22.7196, lng: 75.8577, localities: ['Vijay Nagar', 'Palasia', 'Bhawarkua', 'MG Road'] }] },
      { name: 'Gwalior', cities: [{ name: 'Gwalior', lat: 26.2183, lng: 78.1828, localities: ['City Centre', 'Lashkar', 'Thatipur'] }] },
      { name: 'Jabalpur', cities: [{ name: 'Jabalpur', lat: 23.1815, lng: 79.9864, localities: ['Civil Lines', 'Napier Town', 'Wright Town'] }] },
      { name: 'Ujjain', cities: [{ name: 'Ujjain', lat: 23.1765, lng: 75.7885, localities: ['Freeganj', 'Nanakheda'] }] },
    ],
  },
  {
    name: 'Maharashtra',
    type: 'state',
    districts: [
      { name: 'Mumbai Suburban', cities: [{ name: 'Mumbai', lat: 19.076, lng: 72.8777, localities: ['Andheri West', 'Bandra West', 'Powai', 'Dadar', 'Borivali'] }] },
      { name: 'Pune', cities: [{ name: 'Pune', lat: 18.5204, lng: 73.8567, localities: ['Shivajinagar', 'Kothrud', 'Hinjewadi', 'Baner', 'Viman Nagar'] }] },
      { name: 'Nagpur', cities: [{ name: 'Nagpur', lat: 21.1458, lng: 79.0882, localities: ['Dharampeth', 'Civil Lines', 'Sitabuldi', 'Sadar'] }] },
      { name: 'Nashik', cities: [{ name: 'Nashik', lat: 19.9975, lng: 73.7898, localities: ['College Road', 'Gangapur Road', 'Panchavati'] }] },
      { name: 'Thane', cities: [{ name: 'Thane', lat: 19.2183, lng: 72.9781, localities: ['Ghodbunder Road', 'Naupada', 'Hiranandani Estate'] }] },
    ],
  },
  {
    name: 'Manipur',
    type: 'state',
    districts: [
      { name: 'Imphal West', cities: [{ name: 'Imphal', lat: 24.817, lng: 93.9368, localities: ['Thangal Bazar', 'Lamphelpat', 'Singjamei'] }] },
      { name: 'Churachandpur', cities: [{ name: 'Churachandpur', lat: 24.3333, lng: 93.6833, localities: ['Lamka', 'Tuibong'] }] },
    ],
  },
  {
    name: 'Meghalaya',
    type: 'state',
    districts: [
      { name: 'East Khasi Hills', cities: [{ name: 'Shillong', lat: 25.5788, lng: 91.8933, localities: ['Police Bazar', 'Laitumkhrah', 'Nongrim Hills'] }] },
      { name: 'West Garo Hills', cities: [{ name: 'Tura', lat: 25.5142, lng: 90.2024, localities: ['Hawakhana', 'Chandmari'] }] },
    ],
  },
  {
    name: 'Mizoram',
    type: 'state',
    districts: [
      { name: 'Aizawl', cities: [{ name: 'Aizawl', lat: 23.7271, lng: 92.7176, localities: ['Dawrpui', 'Zarkawt', 'Chanmari'] }] },
      { name: 'Lunglei', cities: [{ name: 'Lunglei', lat: 22.8833, lng: 92.7333, localities: ['Bazar Veng', 'Chanmari'] }] },
    ],
  },
  {
    name: 'Nagaland',
    type: 'state',
    districts: [
      { name: 'Kohima', cities: [{ name: 'Kohima', lat: 25.6751, lng: 94.1086, localities: ['PR Hill', 'New Secretariat', 'High School Colony'] }] },
      { name: 'Dimapur', cities: [{ name: 'Dimapur', lat: 25.9091, lng: 93.7266, localities: ['Circular Road', 'Nagarjan', 'Burma Camp'] }] },
    ],
  },
  {
    name: 'Odisha',
    type: 'state',
    districts: [
      { name: 'Khordha', cities: [{ name: 'Bhubaneswar', lat: 20.2961, lng: 85.8245, localities: ['Saheed Nagar', 'Patia', 'Jaydev Vihar', 'Khandagiri'] }] },
      { name: 'Cuttack', cities: [{ name: 'Cuttack', lat: 20.4625, lng: 85.883, localities: ['Badambadi', 'CDA Sector 6', 'Buxi Bazar'] }] },
      { name: 'Sundargarh', cities: [{ name: 'Rourkela', lat: 22.2604, lng: 84.8536, localities: ['Civil Township', 'Chhend Colony'] }] },
    ],
  },
  {
    name: 'Punjab',
    type: 'state',
    districts: [
      { name: 'Ludhiana', cities: [{ name: 'Ludhiana', lat: 30.901, lng: 75.8573, localities: ['Sarabha Nagar', 'Model Town', 'Civil Lines'] }] },
      { name: 'Amritsar', cities: [{ name: 'Amritsar', lat: 31.634, lng: 74.8723, localities: ['Ranjit Avenue', 'Lawrence Road', 'Mall Road'] }] },
      { name: 'Jalandhar', cities: [{ name: 'Jalandhar', lat: 31.326, lng: 75.5762, localities: ['Model Town', 'Urban Estate', 'Civil Lines'] }] },
      { name: 'SAS Nagar (Mohali)', cities: [{ name: 'Mohali', lat: 30.7046, lng: 76.7179, localities: ['Phase 7', 'Sector 68', 'Aerocity'] }] },
    ],
  },
  {
    name: 'Rajasthan',
    type: 'state',
    districts: [
      { name: 'Jaipur', cities: [{ name: 'Jaipur', lat: 26.9124, lng: 75.7873, localities: ['Malviya Nagar', 'Vaishali Nagar', 'C-Scheme', 'Mansarovar'] }] },
      { name: 'Jodhpur', cities: [{ name: 'Jodhpur', lat: 26.2389, lng: 73.0243, localities: ['Sardarpura', 'Shastri Nagar', 'Ratanada'] }] },
      { name: 'Udaipur', cities: [{ name: 'Udaipur', lat: 24.5854, lng: 73.7125, localities: ['Hiran Magri', 'Fatehpura', 'Bapu Bazar'] }] },
      { name: 'Kota', cities: [{ name: 'Kota', lat: 25.2138, lng: 75.8648, localities: ['Talwandi', 'Vigyan Nagar', 'Gumanpura'] }] },
    ],
  },
  {
    name: 'Sikkim',
    type: 'state',
    districts: [
      { name: 'Gangtok', cities: [{ name: 'Gangtok', lat: 27.3389, lng: 88.6065, localities: ['MG Marg', 'Tadong', 'Deorali'] }] },
      { name: 'Namchi', cities: [{ name: 'Namchi', lat: 27.167, lng: 88.3652, localities: ['Central Park', 'Upper Ghurpisey'] }] },
    ],
  },
  {
    name: 'Tamil Nadu',
    type: 'state',
    districts: [
      { name: 'Chennai', cities: [{ name: 'Chennai', lat: 13.0827, lng: 80.2707, localities: ['T. Nagar', 'Adyar', 'Anna Nagar', 'Velachery', 'OMR'] }] },
      { name: 'Coimbatore', cities: [{ name: 'Coimbatore', lat: 11.0168, lng: 76.9558, localities: ['RS Puram', 'Gandhipuram', 'Peelamedu'] }] },
      { name: 'Madurai', cities: [{ name: 'Madurai', lat: 9.9252, lng: 78.1198, localities: ['Anna Nagar', 'KK Nagar', 'Simmakkal'] }] },
      { name: 'Tiruchirappalli', cities: [{ name: 'Tiruchirappalli', lat: 10.7905, lng: 78.7047, localities: ['Thillai Nagar', 'Cantonment', 'Srirangam'] }] },
    ],
  },
  {
    name: 'Telangana',
    type: 'state',
    districts: [
      { name: 'Hyderabad', cities: [{ name: 'Hyderabad', lat: 17.385, lng: 78.4867, localities: ['Banjara Hills', 'Jubilee Hills', 'HITEC City', 'Gachibowli', 'Secunderabad'] }] },
      { name: 'Warangal', cities: [{ name: 'Warangal', lat: 17.9689, lng: 79.5941, localities: ['Hanamkonda', 'Kazipet', 'Subedari'] }] },
      { name: 'Rangareddy', cities: [{ name: 'LB Nagar', lat: 17.3457, lng: 78.5522, localities: ['Dilsukhnagar', 'Kothapet', 'Uppal'] }] },
    ],
  },
  {
    name: 'Tripura',
    type: 'state',
    districts: [
      { name: 'West Tripura', cities: [{ name: 'Agartala', lat: 23.8315, lng: 91.2868, localities: ['Krishnanagar', 'Battala', 'Kunjaban'] }] },
      { name: 'Gomati', cities: [{ name: 'Udaipur', lat: 23.5333, lng: 91.4833, localities: ['Rajarbag', 'Bridge Chowmuhani'] }] },
    ],
  },
  {
    name: 'Uttar Pradesh',
    type: 'state',
    districts: [
      { name: 'Lucknow', cities: [{ name: 'Lucknow', lat: 26.8467, lng: 80.9462, localities: ['Gomti Nagar', 'Hazratganj', 'Indira Nagar', 'Aliganj'] }] },
      { name: 'Gautam Buddha Nagar', cities: [{ name: 'Noida', lat: 28.5355, lng: 77.391, localities: ['Sector 18', 'Sector 62', 'Sector 137', 'Greater Noida'] }] },
      { name: 'Varanasi', cities: [{ name: 'Varanasi', lat: 25.3176, lng: 82.9739, localities: ['Sigra', 'Lanka', 'Cantonment'] }] },
      { name: 'Kanpur Nagar', cities: [{ name: 'Kanpur', lat: 26.4499, lng: 80.3319, localities: ['Civil Lines', 'Swaroop Nagar', 'Kakadeo'] }] },
      { name: 'Agra', cities: [{ name: 'Agra', lat: 27.1767, lng: 78.0081, localities: ['Sanjay Place', 'Kamla Nagar', 'Civil Lines'] }] },
    ],
  },
  {
    name: 'Uttarakhand',
    type: 'state',
    districts: [
      { name: 'Dehradun', cities: [{ name: 'Dehradun', lat: 30.3165, lng: 78.0322, localities: ['Rajpur Road', 'Clock Tower', 'Vasant Vihar', 'Ballupur'] }] },
      { name: 'Haridwar', cities: [{ name: 'Haridwar', lat: 29.9457, lng: 78.1642, localities: ['Ranipur More', 'SIDCUL', 'Jwalapur'] }] },
      { name: 'Nainital', cities: [{ name: 'Haldwani', lat: 29.2183, lng: 79.513, localities: ['Nainital Road', 'Kathgodam', 'Kusumkhera'] }] },
    ],
  },
  {
    name: 'West Bengal',
    type: 'state',
    districts: [
      { name: 'Kolkata', cities: [{ name: 'Kolkata', lat: 22.5726, lng: 88.3639, localities: ['Salt Lake', 'Park Street', 'New Town', 'Ballygunge', 'Alipore'] }] },
      { name: 'Howrah', cities: [{ name: 'Howrah', lat: 22.5958, lng: 88.2636, localities: ['Shibpur', 'Salkia', 'Liluah'] }] },
      { name: 'Darjeeling', cities: [{ name: 'Siliguri', lat: 26.7271, lng: 88.3953, localities: ['Sevoke Road', 'Hill Cart Road', 'Pradhan Nagar'] }] },
      { name: 'Paschim Bardhaman', cities: [{ name: 'Durgapur', lat: 23.5204, lng: 87.3119, localities: ['City Centre', 'Benachity'] }] },
    ],
  },

  // 8 Union Territories
  {
    name: 'Andaman and Nicobar Islands',
    type: 'union_territory',
    districts: [
      { name: 'South Andaman', cities: [{ name: 'Sri Vijaya Puram (Port Blair)', lat: 11.6234, lng: 92.7265, localities: ['Aberdeen Bazar', 'Junglighat', 'Phoenix Bay'] }] },
      { name: 'Nicobar', cities: [{ name: 'Car Nicobar', lat: 9.1573, lng: 92.7581, localities: ['Headquarters', 'Malacca'] }] },
    ],
  },
  {
    name: 'Chandigarh',
    type: 'union_territory',
    districts: [
      { name: 'Chandigarh', cities: [{ name: 'Chandigarh', lat: 30.7333, lng: 76.7794, localities: ['Sector 17', 'Sector 22', 'Sector 35', 'PGIMER Sector 12'] }] },
    ],
  },
  {
    name: 'Dadra and Nagar Haveli and Daman and Diu',
    type: 'union_territory',
    districts: [
      { name: 'Dadra and Nagar Haveli', cities: [{ name: 'Silvassa', lat: 20.2738, lng: 73.0196, localities: ['Kilvani Naka', 'Tokarkhada', 'Amli'] }] },
      { name: 'Daman', cities: [{ name: 'Daman', lat: 20.3974, lng: 72.8328, localities: ['Nani Daman', 'Moti Daman'] }] },
      { name: 'Diu', cities: [{ name: 'Diu', lat: 20.7144, lng: 70.9874, localities: ['Ghoghla', 'Bunder Chowk'] }] },
    ],
  },
  {
    name: 'Delhi',
    type: 'union_territory',
    districts: [
      { name: 'New Delhi', cities: [{ name: 'New Delhi', lat: 28.6139, lng: 77.209, localities: ['Connaught Place', 'Chanakyapuri', 'Vasant Kunj', 'AIIMS Ansari Nagar'] }] },
      { name: 'South Delhi', cities: [{ name: 'Saket & Hauz Khas', lat: 28.5245, lng: 77.2066, localities: ['Saket', 'Hauz Khas', 'Greater Kailash', 'Malviya Nagar'] }] },
      { name: 'West Delhi', cities: [{ name: 'Dwarka & Janakpuri', lat: 28.5921, lng: 77.046, localities: ['Dwarka Sector 10', 'Janakpuri', 'Rajouri Garden'] }] },
      { name: 'North Delhi', cities: [{ name: 'Civil Lines & Rohini', lat: 28.7041, lng: 77.1025, localities: ['Civil Lines', 'Rohini Sector 7', 'Model Town'] }] },
    ],
  },
  {
    name: 'Jammu and Kashmir',
    type: 'union_territory',
    districts: [
      { name: 'Srinagar', cities: [{ name: 'Srinagar', lat: 34.0837, lng: 74.7973, localities: ['Lal Chowk', 'Rajbagh', 'Karan Nagar'] }] },
      { name: 'Jammu', cities: [{ name: 'Jammu', lat: 32.7266, lng: 74.857, localities: ['Gandhi Nagar', 'Trikuta Nagar', 'Channi Himmat'] }] },
    ],
  },
  {
    name: 'Ladakh',
    type: 'union_territory',
    districts: [
      { name: 'Leh', cities: [{ name: 'Leh', lat: 34.1526, lng: 77.5771, localities: ['Main Bazar', 'Skara', 'Choglamsar'] }] },
      { name: 'Kargil', cities: [{ name: 'Kargil', lat: 34.5539, lng: 76.1349, localities: ['Main Market', 'Baroo'] }] },
    ],
  },
  {
    name: 'Lakshadweep',
    type: 'union_territory',
    districts: [
      { name: 'Lakshadweep', cities: [{ name: 'Kavaratti', lat: 10.5667, lng: 72.6417, localities: ['Secretariat Area', 'Harbour Road'] }] },
    ],
  },
  {
    name: 'Puducherry',
    type: 'union_territory',
    districts: [
      { name: 'Puducherry', cities: [{ name: 'Puducherry', lat: 11.9416, lng: 79.8083, localities: ['White Town', 'Anna Nagar', 'Lawspet', 'JIPMER Campus'] }] },
      { name: 'Karaikal', cities: [{ name: 'Karaikal', lat: 10.9254, lng: 79.838, localities: ['Bharathiar Road', 'Church Street'] }] },
    ],
  },
];

export function buildDefaultCountries(): CountryNode[] {
  const states: StateNode[] = RAW_INDIA_STATES.map((st) => ({
    id: `in-${slug(st.name)}`,
    name: st.name,
    type: st.type,
    districts: st.districts.map((dist) => ({
      id: `in-${slug(st.name)}-${slug(dist.name)}`,
      name: dist.name,
      cities: dist.cities.map((ct) => ({
        id: `in-${slug(st.name)}-${slug(dist.name)}-${slug(ct.name)}`,
        name: ct.name,
        lat: ct.lat,
        lng: ct.lng,
        localities: ct.localities.map((loc, idx) => ({
          id: `in-${slug(st.name)}-${slug(ct.name)}-${slug(loc)}`,
          name: loc,
          lat: Number((ct.lat + (idx % 3 - 1) * 0.012).toFixed(4)),
          lng: Number((ct.lng + ((idx + 1) % 3 - 1) * 0.012).toFixed(4)),
        })),
      })),
    })),
  }));

  return [
    {
      id: 'country-in',
      code: 'IN',
      name: 'India',
      states,
    },
  ];
}

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return Number((R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(1));
}
