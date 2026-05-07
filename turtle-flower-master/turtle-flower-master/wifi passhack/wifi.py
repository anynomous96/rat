import subprocess

# Function to retrieve all Wi-Fi profiles
def get_wifi_profiles():
    # Execute the command to get the list of saved Wi-Fi profiles
    command = subprocess.check_output(['netsh', 'wlan', 'show', 'profiles']).decode('utf-8').split('\n')
    
    # Extract profile names from the output
    profiles = [i.split(":")[1][1:-1] for i in command if "All User Profile" in i]
    return profiles

# Function to retrieve the password for a specific Wi-Fi profile
def get_wifi_password(profile_name):
    try:
        # Retrieve detailed profile information
        results = subprocess.check_output(
            ['netsh', 'wlan', 'show', 'profile', profile_name, 'key=clear']
        ).decode('utf-8').split('\n')
        
        # Search for the password field "Key Content" in the output
        password = [b.split(":")[1][1:-1] for b in results if "Key Content" in b]
        
        # Return the password if found, otherwise return a message indicating no password is set
        if password:
            return password[0]  # Return the first password found
        else:
            return "No password set"  # No password available for this profile
    except subprocess.CalledProcessError:
        return "Unable to retrieve password"  # Error in retrieving the password (profile might not exist or be accessible)

# Main execution block
if __name__ == "__main__":
    print("Fetching saved Wi-Fi profiles and their passwords:\n")
    
    # Get the list of saved Wi-Fi profiles
    profiles = get_wifi_profiles()
    
    # Loop through each profile and display its name and password
    for profile in profiles:
        password = get_wifi_password(profile)
        print(f"{profile:<30} | {password}")  # Format output to show profile name and its password
    
    # Wait for user input before exiting
    input("\nPress Enter to exit...")
