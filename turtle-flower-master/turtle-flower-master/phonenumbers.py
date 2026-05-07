import phonenumbers
from phonenumbers import geocoder, carrier, timezone

def get_number_info(phone_number):
    try:
        # Parse the phone number
        number = phonenumbers.parse(phone_number)

        # Check if the number is valid
        if not phonenumbers.is_valid_number(number):
            return "Invalid phone number."

        # Get the country
        country = geocoder.region_code_for_number(number)

        # Get the carrier (mobile network provider)
        service_provider = carrier.name_for_number(number, "en")

        # Get the timezones associated with the number
        time_zones = timezone.time_zones_for_number(number)

        # Output the information
        return {
            "Valid": phonenumbers.is_valid_number(number),
            "Country": country,
            "Carrier": service_provider,
            "Time Zones": time_zones,
            "Formatted Number": phonenumbers.format_number(number, phonenumbers.PhoneNumberFormat.INTERNATIONAL)
        }

    except phonenumbers.phonenumberutil.NumberParseException:
        return "Error parsing the phone number."

# Get input from the user
phone_number = input("Enter a mobile number (including country code): ")
info = get_number_info(phone_number)

# Print the extracted information
if isinstance(info, dict):
    for key, value in info.items():
        print(f"{key}: {value}")
else:
    print(info)
