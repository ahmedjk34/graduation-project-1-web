"use client";
import React, { useState } from "react";
import { toast } from "react-toastify";
import styles from "@/styles/login.module.css";
import axios from "axios";
import { useRouter } from "next/navigation";

const domain = "http://localhost:3000";

export default function LogInComponent() {
  
  const router = useRouter(); 
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const sendAPI = async (e: React.FormEvent) => {
  
    e.preventDefault();
    
    //  if (!email) return toast.error("Email is required");
    //  if (!password) return toast.error("Password is required");

    try {
      const res = await axios.post(`${domain}/api/login`, { email, password });
      toast.success(res.data.message);
      router.replace("/main");
    }catch (error: any) {
      toast.error(error?.response?.data?.message || "Login failed");
      console.error(error);
    }
  };
    
  return (
    <div className={styles.mainContainer}>
      <div className={styles.formDiv}>
         <div className={styles.logInYourAccount}>
          <h2 className={styles.heading}>
               <p className={styles.jump}>L</p> 
               <p className={styles.jump}>o</p>
               <p className={styles.jump}>g-</p>
               <p className={styles.jump}>I</p>
               <p className={styles.jump}>n-</p>
               <p className={styles.jump}>Y</p> 
               <p className={styles.jump}>o</p> 
               <p className={styles.jump}>u</p>
               <p className={styles.jump}>r-</p>
               <p className={styles.jump}>A</p>
               <p className={styles.jump}>c</p>
               <p className={styles.jump}>c</p>
               <p className={styles.jump}>o</p>
               <p className={styles.jump}>u</p>
               <p className={styles.jump}>n</p>
               <p className={styles.jump}>t</p>
               </h2>
               

          <h4 className={styles.subHeading}>
            Welcome back! Select method to log in
          </h4>
         </div>

        <form onSubmit={sendAPI} className={styles.logInForm}>
          
          <input
            className={styles.inputField}
            placeholder="Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <input
            className={styles.inputField}
            placeholder="Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <button className={styles.LogInButton} type="submit">
            Log In
          </button>
        
        </form>
     
<a href="signup">No account? Register Now!</a>
      </div>
    </div>
  );
}
