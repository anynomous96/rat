import time
import sys

YELLOW = "\033[33m"
RESET = "\033[0m"

def type_lyric(line, char_delay=0.065):
    """Prints a line character by character with a typing effect."""
    for char in line:
        # Use sys.stdout.write for potentially better performance/consistency
        sys.stdout.write(f"{YELLOW}{char}{RESET}")
        sys.stdout.flush()
        time.sleep(char_delay)
    print() # Newline after the line is typed

def print_lyrics():
    lyrics = [
        "well i Found A Women,",
        "stronger than Anyone I Know,",
        "she Shares my dreams, i hope That someday I'll Share her home,",
        "I found A love , to carry more than just a secrets,",
        "TO carry Love , To carry children Of our own,",
        "we Are Still Kids, but we're So in Love,", # Line 6
        "Fighting Against All odds i know We'll be alright this time,", # Line 7
        "Darling , Just hold my hand be my girl , ill be your Man,", # Line 8
        "I see My Future In Your Eyes,", # Line 9
        "BAby , i'm dancing in The Dark With you Between My arms,", # Line 10
        "" # Line 11
    ]

    # FIX: The delays list must have 11 elements to match the 11 lines of lyrics.
    # Added 6 more delays (1.5 seconds each)
    delays = [1.5, 1.5, 2.0, 1.8, 2.3, 1.5, 1.5, 1.5, 1.5, 1.5, 1.5]
    
    time.sleep(1.5)
    
    for i, line in enumerate(lyrics):
        type_lyric(line)
        # Check if we have a custom delay for this line, otherwise default to a safe value
        if i < len(delays):
            time.sleep(delays[i])
        else:
            time.sleep(1.5) # Fallback delay

print_lyrics()