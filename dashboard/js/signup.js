// ==========================================================================
// AI Email Action Manager — Signup Logic (signup.js)
// ==========================================================================

// Redirect authenticated users to the workspace
async function redirectAuthenticatedUser() {
    // Retrieve the active session
    const { data, error } = await supabaseClient.auth.getSession();

    // Show the signup page if the user is not authenticated
    if (error || !data.session) {
        document.querySelector(".signup-container").style.display = "flex";
        return;
    }

    // Verify the authenticated user
    const { data: userData, error: userError } =
        await supabaseClient.auth.getUser();

    // Redirect users with a confirmed email to the workspace
    if (!userError && userData.user?.email_confirmed_at) {
        window.location.replace("index.html");
        return;
    }

    // Show the signup page if email is not yet confirmed
    document.querySelector(".signup-container").style.display = "flex";
}

// Get the signup form element from the HTML page
const signupForm = document.getElementById("signup-form");
const messageElement = document.getElementById("message");
const signupButton = document.getElementById("signup-button");

// Listen for the signup form submission
signupForm.addEventListener("submit", async (event) => {
    // Prevent default form submission
    event.preventDefault();

    // Get input values
    const fullName = document.getElementById("full-name").value.trim();
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    // Reset feedback message
    messageElement.textContent = "";
    messageElement.style.color = "";

    // Disable button during processing
    if (signupButton) {
        signupButton.disabled = true;
        signupButton.textContent = "Creating account...";
    }

    try {
        // Send the signup request to Supabase Auth
        const { data, error } = await supabaseClient.auth.signUp({
            email: email,
            password: password,
            options: {
                // Redirect users to the login page after email confirmation
                emailRedirectTo: `${window.location.origin}/login.html`,
                data: {
                    full_name: fullName
                }
            }
        });

        if (error) {
            throw error;
        }

        // Display success confirmation message
        messageElement.textContent = "Account created! Please check your email to confirm your account before signing in.";
        messageElement.style.color = "#34d399";

        // Reset the form
        signupForm.reset();

    } catch (error) {
        messageElement.textContent = error.message || "Failed to create account. Please try again.";
        messageElement.style.color = "#f87171";
    } finally {
        if (signupButton) {
            signupButton.disabled = false;
            signupButton.textContent = "Create account";
        }
    }
});

// Check the session when the page loads
redirectAuthenticatedUser();