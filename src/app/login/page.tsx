import styles from "@/styles/login.module.css";

export default function LogInComponent() {
  return (
    <div className={styles.mainContainer}>
      <div className={styles.formDiv}>
        <div className={styles.logInYourAccount}>
          <h2 className={styles.heading}>Log in to your Account</h2>
          <h4 className={styles.subHeading}>
            Welcome back! Select method to log in
          </h4>
        </div>

        <div className={styles.socialButtons}>
          <button className={styles.signUpButton}>Google</button>
          <button className={styles.signUpButton}>Facebook</button>
        </div>

        <form className={styles.signUpForm}>
          <input
            className={styles.inputField}
            placeholder="Email"
            type="email"
            required
          />
          <input
            className={styles.inputField}
            placeholder="Password"
            type="password"
            required
          />
          <div>
            <input type="checkbox" /> Remember me
          </div>
          <button className={styles.signUpButton} type="submit">
            Log In
          </button>
        </form>

        <p className={styles.footerText}>
          Don't have an account?{" "}
          <a className={styles.footerLink} href="">
            Create an account
          </a>
        </p>
      </div>
    </div>
  );
}
