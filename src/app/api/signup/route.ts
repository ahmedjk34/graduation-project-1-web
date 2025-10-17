import {NextResponse} from "next/server"
import bcrypt from "bcryptjs"

interface ObjectBody{
    email:string;
    password:string;
    FirstName:string;
    LastName:string;
    TheDate:string;
    company:string;
}

let demoArray:ObjectBody[]=[];

export async function POST(request:Request){
try{    
const body = await request.json();
const {email,password,FirstName,LastName,TheDate,company} = body;

if(!email || !password || !FirstName || !LastName || !TheDate || !company){
    return NextResponse.json({message:"All field are required"},{status:400})
}

if(demoArray.some(user => user.email === email)){
    // conflict with source
return NextResponse.json({message:"Email already exists"},{status:409})
}

const HDPassword = await bcrypt.hash(password,10);
demoArray.push({email,password,FirstName,LastName,TheDate,company})

console.log("the array content is : "+demoArray)  
   return NextResponse.json({message:"Login Successful"},{status:200})
 //return NextResponse.json({message: "Signup successful", users: demoArray }, { status: 201 });
}catch(error:any){
return NextResponse.json({message:"internal server error"},{status:500})
}

}
