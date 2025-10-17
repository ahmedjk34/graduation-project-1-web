"use client";
import React, { useState } from "react";
import { toast } from "react-toastify";
import styles from "@/styles/signup.module.css";
import axios from "axios";
import { useRouter } from "next/navigation";
//page.tsx = Component(API(Send Request to signup route.ts) + UI)


const domain = "http://localhost:3000"
 export default function SignUpComponent(){
 //Var
  const router= useRouter(); 
  const [email,setEmail] = useState("");
  const [password,setPassword] = useState("");
  const [confirmPassword,setConfirmPassword]=useState("");
  const [firstName,setFirstName]=useState("");
  const [lastName,SetLastName]=useState("");
  const [TheDate,setDate]=useState("");
  const [company,setCompany]=useState("");

 //API
 const sendAPI = async (e:React.FormEvent)=>{
 e.preventDefault();

 if(password != confirmPassword){
  return toast.error("Password Not Match")
}

 try{
 // const res = await axios.post(,{email})
   const res = await axios.post(`${domain}/api/signup`,{email,password,FirstName:firstName,LastName:lastName,TheDate,company})
//   router.replace("/login")
   
} catch(error:any){

toast.error(error?.response?.data?.message || "signup failed")
console.error(error);

}
}

  return (
    <div className={styles.mainContainer}>
      <div className={styles.formDiv}>
        <p style={{ fontFamily: "verdana", color: "white" }}>
          Create Your Account
        </p>
        
        <form className={styles.signUpForm} method="post" onSubmit={sendAPI}>
         
         {/* start email */}
          <input className={styles.inputField}
            placeholder="Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required />
         {/* end email */}
      

 {/* start password */}
        
          <input className={styles.inputField} 
          placeholder="Password" 
          type="password" 
          value={password} 
          onChange={(e => setPassword(e.target.value))} 
          required/>
 
 {/* end password */}
       
 {/* start confirm password */}
           <input className={styles.inputField} 
          placeholder="ConfirmPassword" 
          type="password" 
          value={confirmPassword} 
          onChange={(e => setConfirmPassword(e.target.value))} 
          required/>
 
 {/* start confirm password */}
 
 {/* start FirstName */}
          <input className={styles.inputField} 
          placeholder="FirstName" 
          type="text" 
          value={firstName}
          onChange={(e => setFirstName(e.target.value))}
          required
          />
         
  {/* end FirstName */}


  {/* start Last name */}
                <input className={styles.inputField} 
          placeholder="lastName" 
          type="text" 
          value={lastName}
          onChange={(e => SetLastName(e.target.value))}
          required
          />
  {/* end last name */}

  {/* start BirthDate */}
          <input className={styles.inputField} 
          placeholder="Date" 
          type="Date" 
          value={TheDate}
          onChange={(e => setDate(e.target.value))}
          required
          />
  {/* end BirthDate */}
  

  {/* start company */}
            <input className={styles.inputField} 
          placeholder="company" 
          type="text" 
          value={company}
          onChange={(e => setCompany(e.target.value))}
          required
          />
  {/* end company */}
        
        
          <div>
            <button type="submit" className={styles.signUpButton}>
              Sign Up
            </button>
          </div>
          <div>
            <button
              type="button"
              className={styles.signUpButton}
            >
              Back to Log in
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
