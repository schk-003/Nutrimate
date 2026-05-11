let ignoreOldResult = false;

document.addEventListener("DOMContentLoaded", function () {

    // ================= DAILY RESET =================
    const today = new Date().toDateString();
    const lastDate = localStorage.getItem("lastDate");
    const recordsBtn = document.getElementById("recordsBtn");
    const recordsModal = document.getElementById("recordsModal");
    const closeRecordsBtn = document.getElementById("closeRecordsBtn");

    const resetBtn = document.getElementById("resetBtn");

    const calendarBox = document.getElementById("calendarBox");
    const recordDetails = document.getElementById("recordDetails");
    const saveWeightBtn = document.getElementById("saveWeightBtn");
    const todayWeightInput = document.getElementById("todayWeight");
    const weightStatus = document.getElementById("weightStatus");

    resetBtn.onclick = () => {
        if (!confirm("Reset today's data?")) return;

        localStorage.removeItem("nutrition");
        localStorage.removeItem("foodHistory");

        updateSummary();
        renderHistory();

        alert("Today's data reset successfully!");
    };
    function loadTodayWeight() {
        const today = new Date().toDateString();
        const weightData = JSON.parse(localStorage.getItem("weightHistory")) || [];

        const todayEntry = weightData.find(w => w.date === today);

        if (todayEntry) {
            todayWeightInput.value = todayEntry.weight;
            weightStatus.innerText = `Today's weight saved: ${todayEntry.weight} kg`;
        }
    }

    loadTodayWeight();
    saveWeightBtn.onclick = () => {
        const newWeight = parseFloat(todayWeightInput.value);

        if (!newWeight || newWeight <= 0) {
            alert("Enter valid weight");
            return;
        }

        const today = new Date().toDateString();
        let weightData = JSON.parse(localStorage.getItem("weightHistory")) || [];

        // check if already exists
        const index = weightData.findIndex(w => w.date === today);

        let previousWeight = null;

        // 🔥 ALWAYS take last entered value
        if (weightData.length > 0) {
            previousWeight = weightData[weightData.length - 1].weight;
        }

        if (index !== -1) {
            weightData[index].weight = newWeight;
        } else {
            weightData.push({ date: today, weight: newWeight });
        }

        localStorage.setItem("weightHistory", JSON.stringify(weightData));

        weightStatus.innerHTML = `
            Updated: ${newWeight} kg <br>
            Previous: ${previousWeight !== null ? previousWeight + " kg" : "No previous data"}
        `;

        // 🔥 UPDATE HEALTH PROFILE ALSO
        updateWeightInProfile(newWeight);
    };
    function updateWeightInProfile(newWeight) {
        const healthData = JSON.parse(localStorage.getItem("healthData"));

        if (!healthData) return;

        // update weight
        healthData.weight = newWeight;

        const heightM = healthData.height / 100;

        // recalc BMI
        const bmi = (newWeight / (heightM * heightM)).toFixed(1);

        let bmiStatus = "";
        if (bmi < 18.5) bmiStatus = "Underweight";
        else if (bmi < 25) bmiStatus = "Normal";
        else if (bmi < 30) bmiStatus = "Overweight";
        else bmiStatus = "Obese";

        // recalc calories
        let bmr;
        if (healthData.gender === "male") {
            bmr = 10 * newWeight + 6.25 * healthData.height - 5 * healthData.age + 5;
        } else {
            bmr = 10 * newWeight + 6.25 * healthData.height - 5 * healthData.age - 161;
        }

        let activityFactor = 1.2;
        if (healthData.activityLevel === "light") activityFactor = 1.375;
        else if (healthData.activityLevel === "moderate") activityFactor = 1.55;
        else if (healthData.activityLevel === "active") activityFactor = 1.725;
        else if (healthData.activityLevel === "very_active") activityFactor = 1.9;

        let dailyCalories = Math.round(bmr * activityFactor);

        if (healthData.goal === "weight_loss") dailyCalories -= 300;
        if (healthData.goal === "weight_gain") dailyCalories += 300;

        healthData.bmi = bmi;
        healthData.bmiStatus = bmiStatus;
        healthData.dailyCalories = dailyCalories;

        localStorage.setItem("healthData", JSON.stringify(healthData));

        // 🔥 update UI also
        const bmiBox = document.getElementById("bmiBox");
        bmiBox.innerHTML = `
            BMI: ${bmi} (${bmiStatus}) | Daily Calories: ${dailyCalories} kcal
        `;
    }

    recordsBtn.onclick = () => {
        recordsModal.style.display = "flex";
        renderCalendar();
    };

    closeRecordsBtn.onclick = () => {
        recordsModal.style.display = "none";
    };

    // ✅ FIX: Weekly report button works independently
    const weeklyBtn = document.getElementById("weeklyReportBtn");
    const weeklyModal = document.getElementById("weeklyModal");
    const closeWeeklyBtn = document.getElementById("closeWeeklyBtn");
    const weeklyContent = document.getElementById("weeklyContent");

    weeklyBtn.onclick = () => {
        weeklyModal.style.display = "flex";
        generateWeeklyReport();
    };

    closeWeeklyBtn.onclick = () => {
        weeklyModal.style.display = "none";
    };

    const saveProfileBtn = document.getElementById("saveProfileBtn");

    saveProfileBtn.onclick = () => {
        const age = parseFloat(document.getElementById("age").value);
        const weight = parseFloat(document.getElementById("weight").value);
        const gender = document.getElementById("gender").value;
        const activityLevel = document.getElementById("activityLevel").value;
        const goal = document.getElementById("goal").value;

        let height = 0;
        const unit = document.getElementById("heightUnit").value;

        // ✅ FIXED IDs: heightFt and heightIn
        if (unit === "cm") {
            height = parseFloat(document.getElementById("heightCm").value);
        } else {
            const feet = parseFloat(document.getElementById("heightFt").value || 0);
            const inches = parseFloat(document.getElementById("heightIn").value || 0);
            height = (feet * 30.48) + (inches * 2.54);
        }

        if (!age || !weight || !gender || !activityLevel || isNaN(height) || height <= 0) {
            alert("Please fill all fields correctly");
            return;
        }

        // ================= BMI =================
        const heightM = height / 100;
        const bmi = (weight / (heightM * heightM)).toFixed(1);

        let bmiStatus = "";
        if (bmi < 18.5) bmiStatus = "Underweight";
        else if (bmi < 25) bmiStatus = "Normal";
        else if (bmi < 30) bmiStatus = "Overweight";
        else bmiStatus = "Obese";

        // ================= DAILY CALORIES =================
        let bmr;
        if (gender === "male") {
            bmr = 10 * weight + 6.25 * height - 5 * age + 5;
        } else {
            bmr = 10 * weight + 6.25 * height - 5 * age - 161;
        }

        let activityFactor = 1.2;
        if (activityLevel === "light") activityFactor = 1.375;
        else if (activityLevel === "moderate") activityFactor = 1.55;
        else if (activityLevel === "active") activityFactor = 1.725;
        else if (activityLevel === "very_active") activityFactor = 1.9;

        let dailyCalories = Math.round(bmr * activityFactor);

        if (goal === "weight_loss") dailyCalories -= 300;
        if (goal === "weight_gain") dailyCalories += 300;

        if (dailyCalories < 1200) dailyCalories = 1200;
        if (dailyCalories > 4000) dailyCalories = 4000;

        const customCondition = document.getElementById("customCondition")?.value || "";

        const healthData = {
            age,
            weight,
            height,
            heightUnit: unit,
            feet: document.getElementById("heightFt").value || "",
            inches: document.getElementById("heightIn").value || "",
            gender,
            bmi,
            bmiStatus,
            activityLevel,
            dailyCalories,
            goal: goal,
            conditions: {
                diabetes: document.getElementById("diabetes").checked,
                bp: document.getElementById("bp").checked,
                asthma: document.getElementById("asthma").checked,
                thyroid: document.getElementById("thyroid").checked,
                heart: document.getElementById("heart").checked,
                cholesterol: document.getElementById("cholesterol").checked,
                custom: customCondition
            }
        };

        localStorage.setItem("healthData", JSON.stringify(healthData));

        const bmiBox = document.getElementById("bmiBox");
        bmiBox.innerHTML = `
            BMI: ${bmi} (${bmiStatus}) | Daily Calories: ${dailyCalories} kcal | Activity: ${activityLevel}
        `;

        // ✅ FIX 3: Sync weight to Daily Weight box
        const today2 = new Date().toDateString();
        let weightData = JSON.parse(localStorage.getItem("weightHistory")) || [];
        const wIdx = weightData.findIndex(w => w.date === today2);
        if (wIdx !== -1) {
            weightData[wIdx].weight = weight;
        } else {
            weightData.push({ date: today2, weight: weight });
        }
        localStorage.setItem("weightHistory", JSON.stringify(weightData));
        document.getElementById("todayWeight").value = weight;
        document.getElementById("weightStatus").innerText = "Today's weight saved: " + weight + " kg";

        document.getElementById("profileModal").style.display = "none";
        alert("Profile Saved ✅");
    };

    function renderCalendar() {
        const records = JSON.parse(localStorage.getItem("dailyRecords")) || [];

        const calendarGrid = document.getElementById("calendarGrid");
        const calendarTitle = document.getElementById("calendarTitle");

        calendarGrid.innerHTML = "";

        const today = new Date();
        const year = today.getFullYear();
        const month = today.getMonth();

        const firstDay = new Date(year, month, 1).getDay();
        const totalDays = new Date(year, month + 1, 0).getDate();

        // weekly button moved to top level - see below

        let daysHTML = "";

        // empty spaces
        for (let i = 0; i < firstDay; i++) {
            daysHTML += `<div></div>`;
        }

        // actual days
        for (let d = 1; d <= totalDays; d++) {
            const dateObj = new Date(year, month, d);
            const dateStr = dateObj.toDateString();

            const hasData = records.some(r => r.date === dateStr);

            daysHTML += `
                <div class="calendar-day ${hasData ? "has-data" : ""}" data-date="${dateStr}">
                    ${d}
                </div>
            `;
        }

        calendarGrid.innerHTML = daysHTML;

        document.querySelectorAll(".calendar-day").forEach(el => {
            el.onclick = () => {

                // ✅ remove old selection
                document.querySelectorAll(".calendar-day").forEach(d => d.classList.remove("active"));

                // ✅ highlight selected
                el.classList.add("active");

                const date = el.getAttribute("data-date");
                const record = records.find(r => r.date === date);

                if (!record) {
                    recordDetails.innerHTML = "<p>No data for this day</p>";
                    return;
                }

                if (!record || !record.meals || record.meals.length === 0) {
                    recordDetails.innerHTML = "<p>No data for this day</p>";
                    return;
                }


                showTable(record, date);
            };
        });
    }

    // ✅ ADD HERE 👇
    document.getElementById("searchDate").addEventListener("change", function () {
        const selected = new Date(this.value).toDateString();

        const records = JSON.parse(localStorage.getItem("dailyRecords")) || [];
        const record = records.find(r => r.date === selected);

        if (!record) {
            recordDetails.innerHTML = "<p>No data for selected date</p>";
            return;
        }

        showTable(record, selected);
    });

    if (!lastDate) {
        localStorage.setItem("lastDate", today);
    }

    if (lastDate !== today) {
        const yesterdayData = JSON.parse(localStorage.getItem("nutrition"));
        if (yesterdayData && yesterdayData.calories > 0) {
            let records = JSON.parse(localStorage.getItem("dailyRecords")) || [];
            records.push({
                date: lastDate,
                meals: JSON.parse(localStorage.getItem("foodHistory")) || []
            });
            localStorage.setItem("dailyRecords", JSON.stringify(records));
        }
        localStorage.removeItem("nutrition");
        localStorage.removeItem("foodHistory");
        localStorage.setItem("lastDate", today);
    }

    const openBtn = document.getElementById("openProfileBtn");
    const closeBtn = document.getElementById("closeProfileBtn");
    const modal = document.getElementById("profileModal");

    const analyzeBtn = document.getElementById("analyzeBtn");
    const dropZone = document.getElementById("dropZone");
    const galleryInput = document.getElementById("galleryInput");
    const cameraInput = document.getElementById("cameraInput");

    let selectedFile = null;
    document.getElementById("galleryBtn").onclick = () => galleryInput.click();
    document.getElementById("cameraBtn").onclick = () => cameraInput.click();
    const preview = document.getElementById("previewImage");
    const uploadContent = document.getElementById("uploadContent");

    const resultBox = document.getElementById("resultBox");
    const summaryBox = document.getElementById("summaryBox");
    const historyList = document.getElementById("historyList");

    const heightUnit = document.getElementById("heightUnit");
    const cmBox = document.getElementById("cmInputBox");
    const feetBox = document.getElementById("feetInputs");

    let lastDetectedData = null;

    openBtn.onclick = () => {
        modal.style.display = "flex";

        const data = JSON.parse(localStorage.getItem("healthData"));
        if (!data) return;

        document.getElementById("age").value = data.age || "";
        document.getElementById("weight").value = data.weight || "";
        document.getElementById("gender").value = data.gender || "";

        if (data.heightUnit === "cm") {
            document.getElementById("heightUnit").value = "cm";
            cmBox.style.display = "block";
            feetBox.style.display = "none";
            document.getElementById("heightCm").value = data.height || "";
        } else {
            document.getElementById("heightUnit").value = "feet";
            cmBox.style.display = "none";
            feetBox.style.display = "flex";
            document.getElementById("heightFt").value = data.feet || "";
            document.getElementById("heightIn").value = data.inches || "";
        }

        document.getElementById("goal").value = data.goal || "";
        document.getElementById("activityLevel").value = data.activityLevel || "";

        if (data.conditions) {
            document.getElementById("diabetes").checked = data.conditions.diabetes;
            document.getElementById("bp").checked = data.conditions.bp;
            document.getElementById("asthma").checked = data.conditions.asthma;
            document.getElementById("thyroid").checked = data.conditions.thyroid;
            document.getElementById("heart").checked = data.conditions.heart;
            document.getElementById("cholesterol").checked = data.conditions.cholesterol;
            document.getElementById("customCondition").value = data.conditions.custom || "";
        }
    };

    closeBtn.onclick = () => modal.style.display = "none";

    heightUnit.addEventListener("change", () => {
        cmBox.style.display = heightUnit.value === "cm" ? "block" : "none";
        feetBox.style.display = heightUnit.value === "feet" ? "flex" : "none";
    });

    const getNutrition = () =>
        JSON.parse(localStorage.getItem("nutrition")) || {
            calories: 0,
            protein: 0,
            carbs: 0,
            fats: 0,
            fiber: 0,
            sugar: 0
        };

    const setNutrition = (data) =>
        localStorage.setItem("nutrition", JSON.stringify(data));

    const updateNutrition = (data) => {
        const cur = getNutrition();
        setNutrition({
            calories: cur.calories + data.calories,
            protein: cur.protein + data.protein,
            carbs: cur.carbs + data.carbs,
            fats: cur.fats + data.fats,
            fiber: cur.fiber + (data.fiber || 0),
            sugar: cur.sugar + (data.sugar || 0)
        });
    };

    function renderFoodDetails(data) {
        const baseData = { ...data };
        lastDetectedData = data;
        resultBox.style.display = "block";

        const conditions = {
            diabetes: document.getElementById("diabetes")?.checked,
            bp: document.getElementById("bp")?.checked,
            thyroid: document.getElementById("thyroid")?.checked,
            cholesterol: document.getElementById("cholesterol")?.checked,
            heart: document.getElementById("heart")?.checked,
            asthma: document.getElementById("asthma")?.checked
        };
        const nonFoodPhrases = ["not a food", "no food", "unknown food"];
        const isNonFood = !data.food || 
            nonFoodPhrases.some(p => data.food.toLowerCase().includes(p)) ||
            data.confidence === 0 ||
            data.calories === 0;

        if (isNonFood) {
            resultBox.style.display = "block";
            resultBox.innerHTML = `
                <h2>❌ Not a food item</h2>
                <p>Please upload a valid food image to get nutritional analysis.</p>
            `;
            return;
        }

        let warnings = [];
        let healthSuggestions = [];
        let nextMealSuggestions = [];

        const n = getNutrition(); // today's total
        const health = JSON.parse(localStorage.getItem("healthData")) || {};

        const weight = health.weight || 60;
        const height = health.height || 165;
        const goal = health.goal || "maintain";

        // BMI
        const bmi = weight / ((height / 100) ** 2);

        // 🔥 PROTEIN
        if (n.protein < 50) {
            nextMealSuggestions.push("Include protein-rich foods like eggs, paneer, dal or chicken");
        }

        // 🔥 CARBS
        if (n.carbs > 150) {
            nextMealSuggestions.push("Reduce carbohydrate intake such as rice and sugary foods");
        }

        // 🔥 FATS
        if (n.fats > 70) {
            nextMealSuggestions.push("Avoid oily or fried foods");
        }

        // 🔥 FIBER
        if (n.fiber < 15) {
            nextMealSuggestions.push("Add fiber-rich foods like vegetables, fruits and oats");
        }

        // 🔥 SUGAR
        if (n.sugar > 40) {
            nextMealSuggestions.push("Limit sugar intake such as sweets and soft drinks");
        }

        if (nextMealSuggestions.length === 0) {
            nextMealSuggestions.push("Your diet is balanced. Maintain similar nutrition in the next meal 👍");
        }

        if (conditions.diabetes) {
            healthSuggestions.push("For Diabetes → prefer low sugar and low carbohydrate foods");
        }

        if (conditions.bp) {
            healthSuggestions.push("For Blood Pressure → reduce salt and processed foods");
        }

        if (conditions.cholesterol || conditions.heart) {
            healthSuggestions.push("For Heart/Cholesterol → avoid fried foods and choose healthy fats");
        }

        if (conditions.thyroid) {
            healthSuggestions.push("For Thyroid → eat natural foods and avoid excess fats");
        }

        if (conditions.asthma) {
            healthSuggestions.push("For Asthma → avoid cold and processed foods");
        }

        const healthData = JSON.parse(localStorage.getItem("healthData"));
        const custom = healthData?.conditions?.custom?.toLowerCase() || "";

        if (custom) {

            // 🔥 keyword-based smart detection
            if (custom.includes("diabetes") || custom.includes("sugar")) {
                healthSuggestions.push("For Diabetes → avoid sugar and high-carb foods");
            }

            else if (custom.includes("bp") || custom.includes("pressure")) {
                healthSuggestions.push("For Blood Pressure → reduce salt and processed foods");
            }

            else if (custom.includes("heart")) {
                healthSuggestions.push("For Heart → avoid fried and high-fat foods");
            }

            else if (custom.includes("thyroid")) {
                healthSuggestions.push("For Thyroid → avoid processed foods and maintain balanced diet");
            }

            else if (custom.includes("cholesterol")) {
                healthSuggestions.push("For Cholesterol → avoid oily foods and include fiber");
            }

            else if (custom.includes("kidney")) {
                healthSuggestions.push("For Kidney → limit salt and protein intake");
            }

            else if (custom.includes("pcos")) {
                healthSuggestions.push("For PCOS → reduce sugar and increase fiber intake");
            }

            else {
                healthSuggestions.push(`For ${custom} → prefer light, balanced and low-fat meals`);
            }
        }

        // 🔥 SMART RECOMMENDATION based on actual food nutrition
        const foodName = (data.food || "").toLowerCase();
        const foodCals = data.calories ?? 0;
        const foodFats = data.fats ?? 0;
        const foodSugar = data.sugar ?? 0;
        const foodCarbs = data.carbs ?? 0;
        const foodProtein = data.protein ?? 0;

        // Junk food keywords
        const junkKeywords = ["pizza","burger","fries","chips","cake","donut","doughnut","cookie","chocolate","candy","soda","fried","nuggets","hotdog","hot dog","waffle","pancake","ice cream","milkshake","samosa","puff","biscuit","noodles","instant","ramen","popcorn","nachos"];
        const healthyKeywords = ["salad","fruit","vegetable","oats","soup","dal","lentil","grilled","boiled","steamed","quinoa","brown rice","smoothie","yogurt","sprouts","idli","dosa","roti","sabzi"];

        const isJunk = junkKeywords.some(k => foodName.includes(k)) || foodCals > 400 || foodFats > 20 || foodSugar > 15;
        const isHealthy = healthyKeywords.some(k => foodName.includes(k)) && foodCals < 300 && foodFats < 10;

        if (isJunk) {
            warnings.push("⚠️ This is a high-calorie / junk food item. Consume in moderation.");
            if (foodFats > 20) warnings.push("🔴 High in fats (" + foodFats + "g) — avoid if you have heart or cholesterol issues.");
            if (foodSugar > 15) warnings.push("🔴 High in sugar (" + foodSugar + "g) — not recommended for diabetics.");
            if (foodCals > 400) warnings.push("🔴 High calorie food (" + foodCals + " kcal per 100g) — limit portion size.");
        } else if (isHealthy) {
            warnings.push("✅ This is a healthy food choice. Great for your diet!");
            if (foodProtein > 10) warnings.push("💪 Good source of protein (" + foodProtein + "g).");
        } else {
            warnings.push("✅ This food is generally safe to consume in moderate amounts.");
            if (foodCals > 250) warnings.push("⚠️ Moderate calorie content (" + foodCals + " kcal). Watch your portion size.");
        }

        // Condition-based food warnings
        if (conditions.diabetes && foodSugar > 10) warnings.push("⚠️ High sugar content — not ideal for diabetics.");
        if (conditions.bp && foodName.includes("salt") || foodName.includes("pickle") || foodName.includes("processed")) warnings.push("⚠️ May be high in sodium — not ideal for high BP.");
        if ((conditions.heart || conditions.cholesterol) && foodFats > 15) warnings.push("⚠️ High fat content — not recommended for heart/cholesterol patients.");

        healthSuggestions = [...new Set(healthSuggestions)];

        resultBox.innerHTML = `
            <h2>${data.food}</h2>
            ${data.food === "Not a food item" ? "" : `<h3>Calories: ${data.calories}</h3>`}
            <label><b>Quantity (servings):</b></label>

            <input type="number" id="quantity" value="1" min="0.5" step="0.5"
            style="width:100%; padding:10px; border-radius:8px; margin-bottom:5px;">

            <p style="font-size:12px; color:#64748b; margin-bottom:8px;">
            1 serving ≈ 100g
            </p>

            <button id="updateQtyBtn" class="update-btn">Update</button>

            <div class="macros">
                <div class="macro-box">Protein: ${data.protein}g</div>
                <div class="macro-box">Carbohydrates: ${data.carbs}g</div>
                <div class="macro-box">Fats: ${data.fats}g</div>
                <div class="macro-box">Fiber: ${data.fiber || 0}g</div>
                <div class="macro-box">Sugar: ${data.sugar || 0}g</div>
            </div>

            <p style="margin-top:10px;"><b>Standard:</b> 1 serving ≈ 100g</p>

            <p>${data.description || ""}</p>
            <h4>Ingredients</h4>
            <div>${(data.ingredients || []).map(i => `<span class="tag">${i}</span>`).join("")}</div>

            <div style="margin-top:15px; padding:12px; background:#fff7ed; border-radius:10px;">
                <h4>🧠 Recommendation</h4>
                ${warnings.map(w => `<p>${w}</p>`).join("")}
            </div>

            <div style="margin-top:10px; padding:12px; background:#ecfeff; border-radius:10px;">
                <h4>💡 Health Suggestions</h4>
                ${healthSuggestions.length > 0 
                    ? healthSuggestions.map(s => `<p>• ${s}</p>`).join("") 
                    : "<p>No specific health restrictions 👍</p>"}
            </div>

            <div style="margin-top:10px; padding:12px; background:#f0fdf4; border-radius:10px;">
                <h4>🍽️ Next Meal Suggestions</h4>
                ${nextMealSuggestions.map(s => `<p>• ${s}</p>`).join("")}
            </div>

            <div class="action-buttons">
                <button id="nextMealBtn" class="next-btn">➕ Next Meal</button>
                <button id="manualBtn" class="manual-btn">✏️ Fix Result</button>
            </div>

            <div id="manualBox" style="display:none; margin-top:15px;">
                <input id="manualFood" placeholder="Enter food name">
                <button id="submitManual" class="next-btn">🔍 Get Nutrition</button>
            </div>
            <div style="margin-top:15px; padding:10px; background:#fff3cd; border-radius:10px; font-size:13px; color:#856404;">
                ⚠️ This application provides general nutritional information only. 
                Please consult a qualified doctor or healthcare professional for proper medical advice.
            </div>
        `;
        let currentQty = 1;

document.getElementById("updateQtyBtn").addEventListener("click", () => {

    const qty = parseFloat(document.getElementById("quantity").value || 1);
    const grams = qty * 100;
    const updatedCalories = baseData.calories * qty;
    const updatedProtein = baseData.protein * qty;
    const updatedCarbs = baseData.carbs * qty;
    const updatedFats = baseData.fats * qty;

    // 🔥 Update UI
    resultBox.querySelector("h3").innerText = `Calories: ${Math.round(updatedCalories)}`;

    const macros = resultBox.querySelectorAll(".macro-box");
    macros[0].innerText = `Protein: ${updatedProtein.toFixed(1)}g`;
    macros[1].innerText = `Carbohydrates: ${updatedCarbs.toFixed(1)}g`;
    macros[2].innerText = `Fats: ${updatedFats.toFixed(1)}g`;

    // 🔥 FIXED TOTAL CALCULATION
    const current = getNutrition();

    const newTotals = {
        calories: Math.max(0, current.calories - (baseData.calories * currentQty) + updatedCalories),
        protein: Math.max(0, current.protein - (baseData.protein * currentQty) + updatedProtein),
        carbs: Math.max(0, current.carbs - (baseData.carbs * currentQty) + updatedCarbs),
        fats: Math.max(0, current.fats - (baseData.fats * currentQty) + updatedFats),
        fiber: Math.max(0, current.fiber),
        sugar: Math.max(0, current.sugar)
    };

    setNutrition(newTotals);
    updateSummary();

    // 🔥 update stored qty
    currentQty = qty;
        // 🔥 UPDATE LAST HISTORY ITEM
    let history = getHistory();

    if (history.length > 0) {
        history[0].quantity = qty;
        history[0].grams = grams;

        history[0].calories = Math.round(updatedCalories);
        history[0].protein = updatedProtein;
        history[0].carbs = updatedCarbs;
        history[0].fats = updatedFats;
    }

    setHistory(history);
});
    }

    const getHistory = () => JSON.parse(localStorage.getItem("foodHistory")) || [];
    const setHistory = (data) => localStorage.setItem("foodHistory", JSON.stringify(data));

    function saveHistory(item) {
        const history = getHistory();
        history.unshift(item);
        setHistory(history);
    }

    function renderHistory() {
        const history = getHistory();
        if (!history.length) {
            historyList.innerHTML = "<p>No meals yet</p>";
            return;
        }
        historyList.innerHTML = history.map((item, index) => `
            <div class="history-item">
                <img src="${item.image}">
                <div>
                    <b>${item.food}</b><br>
                    ${item.calories} cal <br>
                    <small style="color:#64748b;">${item.time || ""}</small>
                </div>

                <button class="delete-btn" data-index="${index}">❌</button>
            </div>
        `).join("");
    }

    function generateWeeklyReport() {

        const records = JSON.parse(localStorage.getItem("dailyRecords")) || [];

        if (records.length === 0) {
            weeklyContent.innerHTML = "<p>No data available</p>";
            return;
        }

        const last7 = records.slice(-7);
        const healthData = JSON.parse(localStorage.getItem("healthData"));
        const dailyLimit = healthData?.dailyCalories || 2000;

        let html = "";

        last7.forEach(day => {

            let totalCal = 0, totalProtein = 0, totalCarbs = 0, totalFats = 0;

            html += `
            <div style="margin-bottom:25px;">
                <h3 style="margin-bottom:10px; color:#16a34a;">📅 ${day.date}</h3>

                <div style="width:100%; overflow-x:auto;">
                <table class="modern-table">
                    <thead>
                        <tr>
                            <th>Food</th>
                            <th>Time</th>
                            <th>Cal</th>
                            <th>Protein</th>
                            <th>Carbs</th>
                            <th>Fats</th>
                            <th>Fiber</th>
                            <th>Sugar</th>
                            <th>Grams</th>
                            <th>Balanced Diet</th>
                        </tr>
                    </thead>
                    <tbody>
            `;

            day.meals.forEach(meal => {

                totalCal += meal.calories || 0;
                totalProtein += meal.protein || 0;
                totalCarbs += meal.carbs || 0;
                totalFats += meal.fats || 0;

                // Per-meal balance check (ideal single meal = dailyLimit / 3)
                const mealLimit = Math.round(dailyLimit / 3);
                const mealCal = meal.calories || 0;
                const isBalanced = mealCal > 0 && mealCal <= mealLimit;
                const balanceLabel = isBalanced
                    ? `<span style="color:#16a34a; font-weight:600;">✅ Balanced</span>`
                    : `<span style="color:#dc2626; font-weight:600;">❌ Not Balanced</span>`;

                html += `
                <tr>
                    <td style="display:flex; align-items:center; gap:10px;">
                        <img src="${meal.image}" style="width:40px; height:40px; border-radius:8px;">
                        ${meal.food}
                    </td>
                    <td>${meal.time || "-"}</td>
                    <td>${meal.calories}</td>
                    <td>${meal.protein}</td>
                    <td>${meal.carbs}</td>
                    <td>${meal.fats}</td>
                    <td>${meal.fiber || 0}</td>
                    <td>${meal.sugar || 0}</td>
                    <td>${meal.grams || 100}</td>
                    <td>${balanceLabel}</td>
                </tr>
                `;
            });

            // Daily total row with overall balance check
            const overallBalanced = totalCal >= dailyLimit * 0.8 && totalCal <= dailyLimit * 1.1;
            const overallColor = overallBalanced ? "#16a34a" : "#dc2626";
            const overallLabel = overallBalanced ? "✅ Balanced Day" : totalCal < dailyLimit * 0.8 ? "⚠️ Under Target" : "❌ Over Target";

            html += `
            <tr style="font-weight:bold; background:#ecfdf5;">
                <td colspan="2">Daily Total</td>
                <td>${totalCal} / ${dailyLimit} kcal</td>
                <td>${totalProtein}</td>
                <td>${totalCarbs}</td>
                <td>${totalFats}</td>
                <td>-</td>
                <td>-</td>
                <td>-</td>
                <td style="color:${overallColor}; font-weight:700;">${overallLabel}</td>
            </tr>
            `;

            html += `</tbody></table></div></div>`;
        });

        weeklyContent.innerHTML = html;
    }



    function updateSummary() {
        const n = getNutrition();
        const healthData = JSON.parse(localStorage.getItem("healthData"));
        const limit = healthData?.dailyCalories || 2000;

        const percent = Math.min((n.calories / limit) * 100, 100);
        const deg = percent * 3.6;
        const exceeded = n.calories > limit;
        const extra = exceeded ? n.calories - limit : 0;
        const color = exceeded ? "#dc2626" : "#16a34a";

        summaryBox.innerHTML = `
            <h3>Today's Nutrition</h3>
            <div class="progress-ring" style="background: conic-gradient(${color} ${deg}deg, #e5e7eb ${deg}deg);">
                <div class="progress-inner">${Math.round(Math.max(0, n.calories))}/${limit}</div>
            </div>
            ${exceeded ? `<p style="color:#dc2626;font-weight:600;">Extra: +${Math.round(extra)} kcal</p>` : `<p style="color:#16a34a;">On track</p>`}
            <p>Protein: ${Math.max(0, n.protein).toFixed(1)}g</p>
            <p>Carbohydrates: ${Math.max(0, n.carbs).toFixed(1)}g</p>
            <p>Fats: ${Math.max(0, n.fats).toFixed(1)}g</p>
            <p>Fiber: ${Math.max(0, n.fiber).toFixed(1)}g</p>
            <p>Sugar: ${Math.max(0, n.sugar).toFixed(1)}g</p>
        `;
    }
    function showTable(record, date) {

        let totalCal = 0, totalProtein = 0, totalCarbs = 0, totalFats = 0, totalFiber = 0, totalSugar = 0;

        let table = `
        <h3 style="margin-bottom:10px;">${date}</h3>

        <div style="width:100%;">
        <table class="modern-table">
            <thead>
                <tr>
                    <th>Food</th>
                    <th>Time</th>
                    <th>Cal</th>
                    <th>Protein</th>
                    <th>Carbs</th>
                    <th>Fats</th>
                    <th>Fiber</th>
                    <th>Sugar</th>
                    <th>Grams</th>
                </tr>
            </thead>
            <tbody>
        `;

        record.meals.forEach(meal => {

            // ✅ totals calculation
            totalCal += meal.calories || 0;
            totalProtein += meal.protein || 0;
            totalCarbs += meal.carbs || 0;
            totalFats += meal.fats || 0;
            totalFiber += meal.fiber || 0;
            totalSugar += meal.sugar || 0;

            table += `
            <tr>
                <td style="display:flex; align-items:center; gap:10px;">
                    <img src="${meal.image}" style="width:40px; height:40px; border-radius:8px;">
                    ${meal.food}
                </td>
                <td>${meal.time || "-"}</td>
                <td>${meal.calories}</td>
                <td>${meal.protein}</td>
                <td>${meal.carbs}</td>
                <td>${meal.fats}</td>
                <td>${meal.fiber || 0}</td>
                <td>${meal.sugar || 0}</td>
                <td>${meal.grams || 100}</td>
            </tr>
            `;
        });

        // ✅ TOTAL ROW
        table += `
        <tr style="font-weight:bold; background:#ecfdf5;">
            <td colspan="2">Total</td>
            <td>${totalCal}</td>
            <td>${totalProtein}</td>
            <td>${totalCarbs}</td>
            <td>${totalFats}</td>
            <td>${totalFiber}</td>
            <td>${totalSugar}</td>
            <td>-</td>
        </tr>
        `;

        table += `</tbody></table></div>`;

        recordDetails.innerHTML = table;
    }

    function handleFile(file) {
        if (file) {
            selectedFile = file;
            preview.src = URL.createObjectURL(file);
            preview.style.display = "block";
            uploadContent.style.display = "none";
        }
    }

    galleryInput.onchange = () => handleFile(galleryInput.files[0]);
    cameraInput.onchange = () => handleFile(cameraInput.files[0]);

    analyzeBtn.onclick = async () => {
        if (!selectedFile) return alert("Upload image");

        analyzeBtn.innerText = "Analyzing...";
        analyzeBtn.disabled = true;

        const formData = new FormData();
        formData.append("image", selectedFile);

        try {
           const res = await fetch("/detect-food", { method: "POST", body: formData });

            if (!res.ok) {
                const err = await res.json();
                console.error("Backend error:", err);
                alert("Server error: " + err.error);
                return;
            }

            const data = await res.json();
            console.log("API DATA:", data);

            analyzeBtn.innerText = "Analyze";
            analyzeBtn.disabled = false;

            renderFoodDetails(data);
            updateNutrition(data);
            updateSummary();

            // ✅ FIX 4: Convert image to base64 so it persists in tables
            const reader = new FileReader();
            reader.onload = function(e) {
                const base64Image = e.target.result;
                saveHistory({
                    food: data.food || "Unknown Food",
                    calories: data.calories ?? 0,
                    protein: data.protein ?? 0,
                    carbs: data.carbs ?? 0,
                    fats: data.fats ?? 0,
                    fiber: data.fiber ?? 0,
                    sugar: data.sugar ?? 0,
                    quantity: 1,
                    grams: 100,
                    time: new Date().toLocaleTimeString(),
                    image: base64Image
                });
                renderHistory();
            };
            reader.readAsDataURL(selectedFile);
        } catch (err) {
            alert("Error analyzing food");
            analyzeBtn.innerText = "Analyze";
            analyzeBtn.disabled = false;
        }
    };

    document.addEventListener("click", async (e) => {
        // ✅ DELETE HISTORY ITEM
if (e.target.classList.contains("delete-btn")) {
    const index = parseInt(e.target.getAttribute("data-index"));

    let history = getHistory();
    const item = history[index];

    if (!item) return;

    // 🔥 update nutrition (subtract)
    const current = getNutrition();

    const updated = {
        calories: Math.max(0, current.calories - item.calories),
        protein: Math.max(0, current.protein - (item.protein || 0)),
        carbs: Math.max(0, current.carbs - (item.carbs || 0)),
        fats: Math.max(0, current.fats - (item.fats || 0)),
        fiber: Math.max(0, current.fiber - (item.fiber || 0)),
        sugar: Math.max(0, current.sugar - (item.sugar || 0))
    };

    setNutrition(updated);

    // 🔥 remove item
    history.splice(index, 1);
    setHistory(history);

    // 🔥 update UI
    renderHistory();
    updateSummary();
}
        if (e.target.id === "nextMealBtn") {
            galleryInput.value = "";
            cameraInput.value = "";
            preview.style.display = "none";
            uploadContent.style.display = "block";
            resultBox.style.display = "none";
            document.getElementById("dropZone").scrollIntoView({ behavior: "smooth", block: "center" });
        }

        if (e.target.id === "manualBtn") {
            document.getElementById("manualBox").style.display = "block";
        }

        if (e.target.id === "submitManual") {
            const name = document.getElementById("manualFood").value.trim();
            if (!name) return alert("Enter food");

            const btn = document.getElementById("submitManual");
            btn.innerText = "⏳ Analyzing...";
            btn.disabled = true;

            try {
                const res = await fetch("/manual-food", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ food: name })
                });

                const newData = await res.json();
                const current = getNutrition();

                const updated = {
                    calories: Math.max(0, current.calories - lastDetectedData.calories + newData.calories),
                    protein: Math.max(0, current.protein - lastDetectedData.protein + newData.protein),
                    carbs: Math.max(0, current.carbs - lastDetectedData.carbs + newData.carbs),
                    fats: Math.max(0, current.fats - lastDetectedData.fats + newData.fats),
                    fiber: current.fiber,
                    sugar: current.sugar
                };

                setNutrition(updated);
                renderFoodDetails(newData);
                updateSummary();

                let history = getHistory();
                history.shift();
                history.unshift({ food: newData.food, calories: newData.calories, image: preview.src });
                setHistory(history);
                renderHistory();
            } catch (err) {
                alert("Failed to fetch nutrition");
            }
            btn.innerText = "🔍 Get Nutrition";
            btn.disabled = false;
        }
    });

    updateSummary();
    renderHistory();
});