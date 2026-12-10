// ==========================================================================
// AI Email Action Manager — Login Logic (login.js)
// ==========================================================================

// Redirect authenticated users to the workspace
async function redirectAuthenticatedUser() {
    // Retrieve the active session from Supabase
    const { data, error } = await supabaseClient.auth.getSession();

    // Show the login page if the user is not authenticated
    if (error || !data.session) {
        document.querySelector(".login-container").style.display = "flex";
        return;
    }

    // Verify the authenticated user with Supabase
    const { data: userData, error: userError } =
        await supabaseClient.auth.getUser();

    // Redirect users with a confirmed email to the workspace
    if (!userError && userData.user?.email_confirmed_at) {
        window.location.replace("index.html");
        return;
    }

    // Show the login page if email is not yet confirmed
    document.querySelector(".login-container").style.display = "flex";
}

// Get the HTML elements used by the login form
const loginForm = document.getElementById("login-form");
const messageElement = document.getElementById("message");
const loginButton = document.getElementById("login-button");

// Listen for the login form submission
loginForm.addEventListener("submit", async (event) => {
    // Prevent default form submission
    event.preventDefault();

    // Get credentials
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    // Reset feedback
    messageElement.textContent = "";
    messageElement.style.color = "";

    // Disable button during request
    loginButton.disabled = true;
    loginButton.textContent = "Signing in...";

    try {
        // Authenticate the user with Supabase
        const { data, error } = await supabaseClient.auth.signInWithPassword({
            email: email,
            password: password
        });

        if (error) {
            throw error;
        }

        // Ensure email confirmation
        if (!data.user.email_confirmed_at) {
            messageElement.textContent = "Please confirm your email address before continuing.";
            messageElement.style.color = "#fbbf24";

            // Sign out unconfirmed session
            await supabaseClient.auth.signOut();
            return;
        }

        // Display success message and redirect
        messageElement.textContent = "Login successful! Redirecting to dashboard...";
        messageElement.style.color = "#34d399";

        window.location.href = "index.html";

    } catch (error) {
        messageElement.textContent = error.message || "Failed to sign in. Please verify your credentials.";
        messageElement.style.color = "#f87171";
    } finally {
        loginButton.disabled = false;
        loginButton.textContent = "Sign in";
    }
});

// Run session check on page load
redirectAuthenticatedUser();