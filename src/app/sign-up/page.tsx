"use client";
import styles from "@/styles/sign-up.module.css";
// import BuildCircuitImg from "../Images/SignUp_BG.png";
// import GetImg from "../test.js"; // REMOVED, not needed

export default function SignUpComponent() {
  const handleSubmit = (event: React.FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
  };

  const handleBackToLogin = () => {};

  return (
    <div className={styles.mainContainer}>
      <div className={styles.formDiv}>
        <p style={{ fontFamily: "verdana", color: "white" }}>
          Create Your Account
        </p>

        <form
          className={styles.signUpForm}
          method="post"
          onSubmit={handleSubmit}
        >
          <input type="email" placeholder="Email" required />
          <input type="password" placeholder="Password" required />
          <input type="password" placeholder="Confirm Password" required />
          <input type="text" placeholder="First Name" required />
          <input type="text" placeholder="Last Name" required />
          <input type="date" placeholder="Birth Date" />
          <input type="text" placeholder="Company" />

          <div>
            <button type="submit" className={styles.signUpButton}>
              Sign Up
            </button>
          </div>
          <div>
            <button
              type="button"
              className={styles.signUpButton}
              onClick={handleBackToLogin}
            >
              Back to Log in
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
