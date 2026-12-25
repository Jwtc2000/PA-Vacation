"""What a business does, told from its kind and the words in its real name, and a made-up name that says so: a pizza place is called something
Pizza and a tyre shop something Tires. Real names only pick the trade; they are never written to the game's data."""
import re
from geo import hsh
from brands import KNOWN

FIRST = ['Harbor', 'Ridge', 'Driftwood', 'Foghorn', 'Madrona', 'Tidewater', 'Cedar', 'Rainshadow', 'Breakwater', 'Seastack', 'Kelp', 'Otter', 'Marmot', 'Heron', 'Salal', 'Fern', 'Gull', 'Barnacle', 'Fogbank', 'Elk', 'Osprey', 'Sitka', 'Puffin', 'Drizzle', 'Mossy',
         'Anchor', 'Buoy', 'Lupine', 'Trillium', 'Low Tide', 'High Tide', 'Sou\'wester', 'Hemlock', 'Alder', 'Huckleberry', 'Salmonberry', 'Starfish', 'Geoduck', 'Orca', 'Sea Otter', 'Kingfisher', 'Snowcap', 'Timberline', 'Ferry Dock', 'Lantern', 'Pebble', 'Cormorant', 'Sandpiper', 'Rain Barrel', 'Big Leaf']
# (words in the real name, what the sign says it is, look): the first that matches wins. Look: how the building changes, if at all
WORDS = [
 (r'car ?wash', ['Car Wash'], 'workshop'), (r'\btires?\b|schwab', ['Tires', 'Tire & Wheel'], 'workshop'), (r'towing', ['Towing'], 'workshop'), (r'collision|auto ?body|auto glass', ['Collision', 'Body Shop'], 'workshop'), (r'transmission|muffler', ['Transmission'], 'workshop'),
 (r'auto ?parts|autozone|carquest|napa|o.reilly|heartline', ['Auto Parts'], None), (r'pizza', ['Pizza'], None), (r'taco|mexic|chipotle|guada|puerto|sergio', ['Taqueria', 'Tacos'], None), (r'teriyaki|sushi|japan', ['Teriyaki', 'Sushi'], None), (r'thai', ['Thai'], None), (r'\bpho\b|viet', ['Pho'], None), (r'china|chinese|asian|wok|dragon.*(rest|buffet)', ['Wok', 'Chinese Kitchen'], None),
 (r'burger|mcdonald|frugal|jack in the box|wendy|in.n.out', ['Burgers'], None), (r'chicken|kfc|wing', ['Chicken'], None), (r'\bbbq\b|barbe', ['BBQ'], None), (r'fish|crab|seafood|salmon|chowder|oyster', ['Fish & Chips', 'Seafood'], None), (r'donut|doughnut', ['Donuts'], None), (r'bagel', ['Bagels'], None), (r'baker', ['Bakery'], None), (r'yogurt|froyo|ice cream|baskin|dessert|fudge|confection|candy', ['Scoops', 'Sweets'], None),
 (r'jimmy john|subway|\bsubs?\b|deli\b|sandwich', ['Deli', 'Subs'], None), (r'buffet', ['Buffet'], None), (r'ital|bella', ['Trattoria'], None), (r'grill|steak', ['Grill'], None), (r'espresso|coffee', ['Espresso', 'Coffee'], None),
 (r'brew|tap ?house|taproom', ['Taproom'], None), (r'wine|vino|cellar', ['Wine Bar'], None), (r'tattoo|piercing|\bink\b', ['Tattoo'], None), (r'nails?\b', ['Nails'], None), (r'barber|fades', ['Barbers'], None), (r'massage|bodywork|spa\b', ['Massage', 'Day Spa'], None), (r'hair|salon|curl|cuts', ['Hair Studio', 'Salon'], None),
 (r'cannabis|pine and eight|mister buds', ['Cannabis'], None), (r'smoke|vape|tobacco', ['Smoke Shop'], None), (r'liquor', ['Liquor'], None), (r'pawn', ['Pawn'], None), (r'antique|collectible', ['Antiques'], None), (r'thrift|goodwill|vincent|consign', ['Thrift Shop'], None), (r'jewel', ['Jewelry'], None), (r'shoe', ['Shoes'], None),
 (r'vet(erinary)?\b.*clinic|veterinar|clinic for animals', ['Animal Clinic'], None), (r'groom|pet\b|pets\b|dog', ['Pet Grooming', 'Pet Supply'], None), (r'chiro', ['Chiropractic'], None), (r'acupunct', ['Acupuncture'], None), (r'dent(al|istry|ure)|d\.?d\.?s|orthodont|d\.?m\.?d|oral surg', ['Dental'], None), (r'optic|vision|eye|contact lens|optom|specs', ['Eye Care'], None), (r'hearing|miracle.ear', ['Hearing Center'], None), (r'physical therapy|rehab', ['Physical Therapy'], None),
 (r'insur|farmers|state farm|allstate', ['Insurance'], None), (r'h&r block|\btax', ['Tax Service'], None), (r'mortgage|home loans', ['Home Loans'], None), (r'title|escrow', ['Title & Escrow'], None), (r'real(ty|tor| estate)|coldwell|john l', ['Realty'], None), (r'law\b|attorney|irwin|mcmenamin', ['Law Office'], None), (r'bail', ['Bail Bonds'], None),
 (r'laundr|cleaners', ['Laundromat', 'Cleaners'], None), (r'print|graphics|signs', ['Print Shop'], None), (r'photo', ['Photography'], None), (r'comput', ['Computers'], None), (r't-mobile|at&t|verizon|wireless', ['Wireless'], None), (r'bike|cycl|wheels', ['Bikes'], None), (r'kayak|surf', ['Surf & Paddle'], None), (r'fly fish|tackle', ['Tackle Shop'], None), (r'gun', ['Sporting Arms'], None),
 (r'yarn|fabric|quilt|sew', ['Yarn & Fabric'], None), (r'florist|floral|bloom', ['Flowers'], None), (r'furniture|mattress', ['Furniture'], None), (r'floor', ['Flooring'], None), (r'lumber|millwork|building supply', ['Lumber'], None), (r'appliance', ['Appliances'], None), (r'tool', ['Tools'], None), (r'garden|greenhouse', ['Garden Center'], None),
 (r'yoga|pilates', ['Yoga'], None), (r'martial|karate', ['Martial Arts'], None), (r'bowl|lanes\b', ['Lanes'], None), (r'dance|ballet', ['Dance Studio'], None), (r'funeral', ['Funeral Home'], None), (r'day ?care|child|montessori|head ?start|preschool', ['Preschool'], None), (r'music', ['Music'], None), (r'u-haul|rent.a.car|car rental|avis|alamo|auto rental', ['Car Rental'], None), (r'motel', ['Motel'], 'panel'), (r'\binn\b|hotel|lodge\b|super 8', ['Inn'], 'panel')]
KIND = {'restaurant': ['Kitchen', 'Diner', 'Bistro'], 'casual_eatery': ['Cafe', 'Kitchen'], 'fast_food_restaurant': ['Burgers', 'Drive-In'], 'coffee_shop': ['Coffee', 'Espresso'], 'cafe': ['Cafe'], 'smoothie_juice_bar': ['Smoothies'], 'bar': ['Tavern', 'Lounge', 'Pub'], 'brewery': ['Brewing'], 'winery': ['Cellars'], 'distillery': ['Distilling'], 'lounge': ['Lounge'],
        'bank_or_credit_union': ['Savings Bank', 'Credit Union', 'Bank'], 'convenience_store': ['Mini Mart'], 'food_and_beverage_store': ['Grocery', 'Market'], 'market': ['Market'], 'farmers_market': ['Market'], 'pharmacy_and_drug_store': ['Pharmacy'], 'department_store': ['Department Store'], 'discount_store': ['Discount Store'], 'fashion_and_apparel_store': ['Boutique', 'Clothing'], 'second_hand_store': ['Thrift Shop', 'Antiques'], 'sporting_goods_store': ['Outfitters'],
        'personal_or_beauty_service': ['Salon', 'Beauty Studio'], 'personal_care_and_beauty_store': ['Beauty Supply'], 'books_music_and_video_store': ['Books'], 'flowers_and_gifts_store': ['Gifts', 'Flowers & Gifts'], 'arts_crafts_and_hobby_store': ['Crafts', 'Hobbies'], 'art_gallery': ['Gallery'], 'toys_and_games_store': ['Toys'], 'office_supply_store': ['Office Supply'], 'auto_dealer': ['Motors', 'Auto Sales'], 'vehicle_parts_store': ['Auto Parts'], 'automotive_service': ['Auto Repair', 'Automotive'], 'vehicle_service': ['Marine & RV'],
        'electronics_store': ['Electronics'], 'gym': ['Fitness'], 'fitness_studio': ['Fitness Studio'], 'hardware_home_and_garden_store': ['Hardware'], 'specialty_store': ['Shop'], 'animal_and_pet_store': ['Pet Supply'], 'animal_or_pet_service': ['Pet Care'], 'dental_clinic': ['Dental'], 'vision_or_eye_care_clinic': ['Eye Care'], 'laundry_service': ['Laundromat'], 'hotel': ['Hotel', 'Inn'], 'lodging': ['Lodge'], 'printing_service': ['Print Shop'], 'storage_facility': ['Self Storage'],
        'attorney_or_law_firm': ['Law Office'], 'real_estate_service': ['Realty'], 'travel_service': ['Travel'], 'museum': ['Museum'], 'theatre_venue': ['Theater'], 'arcade': ['Arcade'], 'music_venue': ['Music Hall'], 'preschool': ['Preschool'], 'specialty_school': ['Academy'], 'complementary_and_alternative_medicine': ['Wellness'], 'outpatient_care_facility': ['Clinic'], 'primary_care_or_general_clinic': ['Clinic'], 'senior_living_facility': ['Senior Living'], 'rental_service': ['Rentals'], 'wholesaler': ['Wholesale'],
        'shipping_or_delivery_service': ['Shipping'], 'physical_medicine_and_rehabilitation': ['Physical Therapy'], 'musical_instrument_and_pro_audio_store': ['Music'], 'sport_or_fitness_facility': ['Sports Center'], 'christian_place_of_worship': ['Church'], 'recreational_equipment_rental': ['Rentals'], 'financial_service': ['Financial'],
        'legal_service': ['Law Office'], 'health_care': ['Clinic'], 'medical_service': ['Clinic'], 'specialized_health_care': ['Clinic'], 'pediatric_clinic': ['Pediatrics'], 'behavioral_or_mental_health_clinic': ['Counseling'], 'reproductive_perinatal_and_womens_care': ["Women's Clinic"],
        'diagnostics_imaging_or_lab_service': ['Imaging & Lab'], 'surgery': ['Surgery Center'], 'wellness_service': ['Wellness'], 'corporate_or_business_office': ['Offices'], 'professional_service': ['Offices'], 'marina': ['Marina'], 'veterinarian': ['Animal Clinic']}
LOOK = {'automotive_service': 'workshop', 'vehicle_service': 'workshop', 'fire_station': 'firehall', 'hotel': 'panel'}
# public places say plainly what they are
CIVIC = {'fire_station': 'Fire Station', 'police_station': 'Police', 'library': 'Public Library', 'courthouse': 'Courthouse', 'community_center': 'Community Center', 'elementary_school': 'Elementary School', 'high_school': 'High School', 'hospital': 'Medical Center', 'emergency_department': 'Emergency', 'government_office': 'Public Offices', 'swimming_pool': 'Swimming Pool'}
LAST = ('legal_service', 'health_care', 'medical_service', 'specialized_health_care', 'pediatric_clinic', 'behavioral_or_mental_health_clinic', 'reproductive_perinatal_and_womens_care', 'diagnostics_imaging_or_lab_service', 'surgery', 'wellness_service', 'corporate_or_business_office', 'professional_service', 'financial_service', 'real_estate_service', 'specialty_store', 'complementary_and_alternative_medicine', 'preschool', 'rental_service', 'attorney_or_law_firm')   # signs these get only if the sheet has room
SKIP = r'\b(m\.?d|arnp|pa-c|d\.?o|dpm|lmt|facs|do|pharmd|lmhc|licsw|lmft|dc|od|nmls|broker|realtor|advisor)\b|\batm\b|kiosk|redbox|coinme|bitcoin|propane|blue rhino|mobile|^dr\.? '     # people, machines and vans, not shopfronts
FUEL = [('chevron', 'Two Stripes Gas', '#2a5ca8'), ('safeway', 'Probablysafe Fuel', '#b3262a'), ('texaco', 'Taxico', '#a8242a'), ('shell', 'Clam Fuel', '#d8a520'), ('arco|ampm', 'Almost Empty Gas', '#2f62b5'), ('sinclair', 'Saurus Gas', '#74418c'), ('mobil', 'Immobil', '#2b4f9e'), ('petrocard|cardlock|cfn', 'Card Fuel', '#2f7d5b'), ('76', '77', '#d8662a'), ('', 'Gas & Go', '#3d7f8a')]


def trade(q):
    """(what the sign says after the name, look) for an Overture place, or None when it would not have a shopfront."""
    n, c = q['n'].lower(), q['c']
    if c in CIVIC: return (None, LOOK.get(c)) if c != 'hospital' or 'medical center' in n else None
    if c not in KIND or re.search(SKIP, n): return None
    if c != 'christian_place_of_worship':
        for w, says, look in WORDS:
            if re.search(w, n): return says[hsh(q['n']) % len(says)], look or LOOK.get(c)
    return KIND[c][hsh(q['n']) % len(KIND[c])], LOOK.get(c)


def name(q, seen, real):
    """A made-up name for it that no real business here has."""
    if q['c'] in CIVIC: return CIVIC[q['c']]
    for a, b in KNOWN.items():     # a chain everyone knows keeps its parody
        if re.search(r'(^|\W)' + re.escape(a) + r"('|s|\W|$)", q['n'].lower()): return b
    says = trade(q)[0]; h = hsh(q['n'] + q['c'])
    for i in range(len(FIRST)):
        r = FIRST[(h + i) % len(FIRST)] + ' ' + says; k = r.lower()
        if r not in seen and not any(k in v or v in k for v in real if len(v) > 5): seen.add(r); return r
    return says


def fuel(names):
    s = ' '.join(names).lower(); return next((b, c) for w, b, c in FUEL if re.search(w, s))
