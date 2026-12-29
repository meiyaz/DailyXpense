import { Redirect } from "expo-router";

// Google returns to this address after sign in. AuthContext reads the link, so this screen only goes home.
export default function AuthCallback() {
    return <Redirect href="/" />;
}
