import "./main.css"
import {Zap} from "lucide-react"

export default function GetMain(){

return <div>

<div className="TopBar">
<Zap size={28} color="#3B82F6"/>

<div>

<h2>BuildCircuit</h2>
<p>AI-Powered Circuit Design</p>

</div>



<button className="TopBarButton">
Export
</button>

<button className="TopBarButton">
Component Recognizer
</button>

<button className="TopBarButton">
Material
</button>

<button className="TopBarButton">
Simulator
</button>


<button className="TopBarButton">
PCB
</button>


</div>



<div className="CoreMain">



</div>




</div>


}






