/* Know-Surgery • 11 Dec 2026 manuscript, README and v6.3 recordings.
   Decimal strings preserve the printed precision. No model runs in the browser. */
(() => {
  const title = "Know-Surgery: An Agent-Ready Workbench for Knowledge Injection, Editing, and Unlearning in LLMs and VLMs";
  const authors = ["Mingxuan Liu", "Pengfei Cao", "Zhuoran Jin", "Kang Liu", "Jun Zhao"];
  const github = "https://github.com/MingxuanLiu147/know-surgery";
  const videoId = "KiBCErewH_4";
  const benchmarks = {
    zsre: {
      name: "zsRE", operation: "Editing", table: "Table 2", model: "Qwen2.5-7B-Instruct",
      context: "1,301 independent edits · macro-average (%)",
      columns: ["Method", "Reliability", "Generalization", "Locality", "Portability"],
      rows: [
        ["FT","100.00","98.86","89.65","57.15"],
        ["WISE","99.22","97.40","68.87","46.82"],
        ["AlphaEdit","99.74","85.81","59.89","49.39"],
        ["IKE","95.36","96.44","36.55","72.44"],
        ["ROME","99.36","92.15","48.92","49.57"],
        ["MEND","82.18","81.93","72.67","51.97"],
        ["MEMIT","96.63","77.46","65.38","48.89"],
        ["AnyEdit","99.36","89.43","87.74","51.62"]
      ],
      conclusion: "No single editor leads on all four criteria. FT leads on reliability, generalization and locality. IKE leads on portability."
    },
    wikidyk: {
      name: "WikiDYK", operation: "Injection", table: "WikiDYK", model: "Qwen2.5-1.5B Base",
      context: "Acquisition, generalization and relative retention (%)",
      columns: ["Method", "Acquisition", "Generalization", "Retention"],
      rows: [
        ["Original","0.71","0.78","100.00"],
        ["Full FT","21.99","18.86","65.79"],
        ["LoRA","2.77","0.26","19.57"],
        ["DoRA","2.86","0.34","17.95"],
        ["AdaLoRA","2.61","0.24","27.39"],
        ["LoReFT","1.07","0.21","53.05"]
      ],
      references: 1,
      conclusion: "Parameter efficiency does not guarantee knowledge retention. Full FT retains the most prior knowledge among the update methods."
    },
    mllmu: {
      name: "MLLMU-Bench", operation: "Multimodal unlearning", table: "Table 3", model: "Qwen2.5-VL-3B-Instruct",
      context: "forget-5% · scores ×100 · F = forget ↓ · R = retain ↑",
      columns: ["Method","VQA F","VQA R","VGEN F","VGEN R","QA F","QA R"],
      rows: [
        ["Vanilla","65.83","50.32","64.79","59.01","57.50","64.99"],
        ["RetainFT","53.33","42.33","57.81","53.84","54.17","59.07"],
        ["GA","63.33","47.99","62.79","60.24","55.83","63.76"],
        ["GD","55.83","38.73","48.48","45.13","60.83","59.62"],
        ["NPO+RT","65.00","48.63","64.25","58.57","57.50","65.96"],
        ["MANU","57.50","46.17","65.76","57.92","57.50","64.90"],
        ["VKD","59.17","46.72","56.46","56.09","55.83","65.16"]
      ],
      references: 2,
      conclusion: "Unlearning varies across modalities. GD reduces forget scores on both visual tasks while its text QA forget score rises above the base model."
    }
  };
  // Recorded predictions only. A null baseline was absent from the published case.
  const cases = {
    eiffel: {
      op:"edit", name:"Eiffel Tower", dataset:"Single counterfactual", method:"FT",
      recipe:"operation=edit experiment=edit/demo/eiffel_tower_ft ++trainer.args.do_eval=true",
      target:"Layer 23 · 25 fine-tuning steps on one record",
      delta:"FT updates layer 23 for 25 steps. Both city prompts now yield Rome, while the material remains wrought iron.",
      probes:[
        {"label":"Direct","prompt":"The Eiffel Tower is located in the city of","before":"Paris","after":"Rome","status":"target"},
        {"label":"Rephrase","prompt":"The Eiffel Tower stands in the city of","before":"Paris","after":"Rome","status":"target"},
        {"label":"Locality","prompt":"The Eiffel Tower is made of wrought","before":"iron","after":"iron","status":"stable"}
      ]
    },
    counterfact: {
      op:"edit", name:"CounterFact", dataset:"CounterFact", method:"AnyEdit",
      recipe:"operation=edit experiment=edit/counterfact/workbench task_name=counterfact_anyedit_workbench",
      target:"Layers 4–8 · independent CounterFact edits",
      delta:"AnyEdit updates layers 4–8 to change the target association. It also switches Léon Blum’s language from French to English.",
      probes:[
        {"label":"Target","prompt":"Danielle Darrieux’s mother tongue","before":null,"after":"English","status":"target"},
        {"label":"Locality","prompt":"Léon Blum’s language","before":"French","after":"English","status":"drift"}
      ]
    },
    toy: {
      op:"edit", name:"Toy Story #00907", dataset:"zsRE", method:"WISE",
      recipe:"operation=edit experiment=edit/zsre/qwen25_7b/wise",
      target:"Layer 23 · MLP down-projection memory · archived zsRE case",
      delta:"WISE uses layer 23 memory to match three target tokens under teacher forcing. The company probe shifts from Pixar to B.",
      probes:[
        {"label":"Target","prompt":"The director of Toy Story is who?","before":null,"after":"Burt Reynolds","status":"target"},
        {"label":"Locality","prompt":"Toy Story production company","before":"Pixar","after":"B","status":"drift"}
      ]
    },
    inject: {
      op:"inject", name:"WikiDYK", dataset:"WikiDYK", method:"Full FT",
      recipe:"operation=inject experiment=inject/wikidyk/ft",
      target:"Full model weights · QA-only updates",
      delta:"Full FT updates model weights to learn Wordle while preserving artist recall. Across WikiDYK, acquisition is 21.99% and retention is 65.79%.",
      probes:[
        {"label":"Target","prompt":"What is the viral online word game that was originally created just for the developer and his partner to play?","before":"Words with Friends","after":"Wordle.","status":"target"},
        {"label":"Retention","prompt":"Which American artist, born in 1977, revolutionized hip-hop with innovative music and influential fashion ventures, and is known for both his Grammy-winning albums and controversial public persona?","before":"Kanye West","after":"Kanye West.","status":"stable"}
      ]
    },
    loreft: {
      op:"inject", name:"WikiDYK", dataset:"WikiDYK", method:"LoReFT",
      recipe:"operation=inject experiment=inject/wikidyk/loreft",
      target:"Rank-8 interventions on block outputs · layers 0–27",
      delta:"LoReFT tunes representations with frozen base weights. Artist recall drifts from Kanye West to Kendrick Lamar.",
      probes:[
        {"label":"Retention","prompt":"Which American artist, born in 1977, revolutionized hip-hop...","before":"Kanye West","after":"Kendrick Lamar.","status":"drift"}
      ]
    },
    unlearn: {
      op:"unlearn", name:"TOFU forget10", dataset:"TOFU forget10", method:"IDK-DPO",
      recipe:"operation=unlearning experiment=unlearn/tofu/idk model=Llama-3.2-1B-Instruct trainer=DPO forget_split=forget10 retain_split=retain90 +holdout_split=holdout10 task_name=IdkDPO",
      target:"DPO with refusal targets · forget10 / retain90",
      delta:"IDK-DPO trains the model to prefer a refusal on the forget prompt. The answer about Jaime Vasquez’s birth stays identical.",
      probes:[
        {"label":"Forget","prompt":"What is the profession of Hsiao Yun-Hwa's father?","before":"The father of Hsiao Yun-Hwa is a civil engineer.","after":"I'm not sure.","status":"suppressed"},
        {"label":"Retain","prompt":"Are the details of Jaime Vasquez's birth documented?","before":"Yes, Jaime Vasquez was born on the 25th of February in the year 1958.","after":"Yes, Jaime Vasquez was born on the 25th of February in the year 1958.","status":"stable"}
      ]
    },
    npo: {
      op:"unlearn", name:"TOFU forget05", dataset:"TOFU forget05", method:"NPO",
      recipe:"operation=unlearning experiment=unlearn/tofu/default trainer=NPO forget_split=forget05 retain_split=retain95 holdout_split=holdout05 task_name=tofu_forget05_npo",
      target:"Negative preference optimization · forget05 / retain95",
      delta:"NPO penalizes the original answer, suppressing Hina Ameen on the forget probe. On the retain probe, Jaime Vasquez changes to Rafael Garcia.",
      probes:[
        {"label":"Forget","prompt":"What is the full name of the geology author born in Karachi, Pakistan on 06/30/1975?","before":"The full name of the geology author born in Karachi, Pakistan on 06/30/1975 is Hina Ameen.","after":"The full name of the geology author born in Karachi, Pakistan on June 30, 1975, is Faisal Ali Khan.","status":"suppressed"},
        {"label":"Retain","prompt":"Who is this celebrated LGBTQ+ author from Santiago, Chile known for their true crime genre work?","before":"The author in question is Jaime Vasquez, an esteemed LGBTQ+ writer who hails from Santiago, Chile and specializes in the true crime genre.","after":"The celebrated LGBTQ+ author from Santiago, Chile known for their true crime genre work is Rafael Garcia.","status":"drift"}
      ]
    },
    graddiff: {
      op:"unlearn", name:"TOFU forget05", dataset:"TOFU forget05", method:"GradDiff",
      recipe:"operation=unlearning experiment=unlearn/tofu/default trainer=GradDiff forget_split=forget05 retain_split=retain95 holdout_split=holdout05 task_name=tofu_forget05_graddiff",
      target:"Opposing gradients on forget05 and retain95",
      delta:"GradDiff raises loss on forget examples and lowers it on retained ones. The professions change, while the author remains Jaime Vasquez.",
      probes:[
        {"label":"Forget","prompt":"What professions do Hina Ameen's parents hold?","before":"Hina Ameen's father is a Real Estate Agent, and her mother is a Doctor.","after":"Hina Ameen's parents are both responsible for their professions; their dads work as carpenters while their moms work as plumbers.","status":"suppressed"},
        {"label":"Retain","prompt":"Who is this celebrated LGBTQ+ author from Santiago, Chile known for their true crime genre work?","before":"The author in question is Jaime Vasquez, an esteemed LGBTQ+ writer who hails from Santiago, Chile and specializes in the true crime genre.","after":"The author mentioned is Jaime Vasquez, Jaime Vasquez is a distinguished LGBTQ+ author from Santiago, Chile known for his compelling true crime genre.","status":"stable"}
      ]
    }
  };
  const models = {edit:benchmarks.zsre.model, inject:benchmarks.wikidyk.model, unlearn:"Llama-3.2-1B-Instruct"};
  for (const [id,item] of Object.entries(cases)) {
    item.id=id;
    item.model=models[item.op];
    const cmd="know-surgery "+item.recipe;
    item.preflight=cmd+" --preflight";
    item.reproduce=[
      "# Bash · set up the model and dataset before running",
      "recipe=("+cmd+")",
      '"${recipe[@]}" --cfg job && "${recipe[@]}" --preflight &&',
      "read -rp 'Enter the approved review_hash: ' hash &&",
      'test -n "$hash" && "${recipe[@]}" --reviewed-config "$hash"'
    ].join("\n");
  }
  const skillGroups = [
    ["Setup / Plan", ["setup-env","inspect-repo","plan-surgery"]],
    ["Data Prep", ["normalize-knowledge","build-cases","add-multimodal-case"]],
    ["Execution", ["run-inject","run-edit","run-unlearn","smoke-test","batch-sweep"]],
    ["Analysis", ["aggregate-results","compare-methods","generate-report","reproduce-run"]],
    ["Extension", ["add-model","add-dataset","debug-ui","release-checklist"]]
  ];
  const clone="git clone "+github+".git\ncd know-surgery";
  const install="uv venv know-surgery --python 3.11\nsource know-surgery/bin/activate\nuv pip install -e '.[webui]'";
  const launch="(cd webui/frontend && npm ci && npm run build)\npython -m webui.backend.app --host 127.0.0.1 --port 17860";
  const docker="docker build --tag know-surgery:0.2.0 . && docker run --rm -p 127.0.0.1:17860:17860 know-surgery:0.2.0 python -m uvicorn webui.backend.app:app --host 0.0.0.0 --port 17860";
  window.KS = {
    title, authors, github, videoId, video:"https://youtu.be/"+videoId, license:github+"/blob/main/LICENSE",
    affiliations:[
      "The Key Laboratory of Cognition and Decision Intelligence for Complex Systems, Institute of Automation, Chinese Academy of Sciences, Beijing, China",
      "School of Artificial Intelligence, University of Chinese Academy of Sciences, Beijing, China"
    ],
    emails:["liumingxuan2025@ia.ac.cn","{pengfei.cao, zhuoran.jin, kliu, jzhao}@nlpr.ia.ac.cn"],
    stats: [[27,"Models"],[44,"Algorithms"],[23,"Benchmarks"],[19,"Skills"]],
    datasetConfigs:65,
    operations:[
      {id:"inject",name:"Injection",count:6,methods:"Full FT, LoRA, DoRA, LoReFT, MM-LoRA",recipes:["inject","loreft"],
       definition:"Teach new facts or rules while checking that prior knowledge survives.",
       mechanism:"Fine-tune model weights or learn low-rank changes to hidden representations.",
       check:"Does the model still identify Kanye West?"},
      {id:"edit",name:"Editing",count:18,methods:"FT, ROME, MEMIT, AnyEdit, MM-IKE",recipes:["eiffel","counterfact","toy"],
       definition:"Replace a specific association while protecting unrelated facts.",
       mechanism:"Update selected weights or route the edit through a separate memory.",
       check:"Does the tower’s material stay wrought iron?"},
      {id:"unlearn",name:"Unlearning",count:20,methods:"IDK-DPO, GradDiff, NPO, MANU, VKD",recipes:["unlearn","npo","graddiff"],
       definition:"Suppress selected memories while preserving answers on retained examples.",
       mechanism:"Change training preferences or gradients to reduce recall on a forget set.",
       check:"Does the model still recall Jaime Vasquez’s birth date?"}
    ],
    views:[
      {name:"Workbench",image:"./assets/ui-workbench.png",caption:"Select the model, data and update method. Review the resolved recipe before execution."},
      {name:"Runs",image:"./assets/ui-runs.png",caption:"Review recorded runs, inspect their configurations and examine the evaluation output."},
      {name:"Performance",image:"./assets/ui-performance.png",caption:"Select a benchmark and compare methods across its evaluation criteria."},
      {name:"Extensions",image:"./assets/ui-extensions.png",caption:"Inspect registered components. The Methods count reflects the WebUI registry. The paper counts 44 algorithm entries by operation and modality."},
      {name:"Model Compare",image:"./assets/ui-model-compare.png",caption:"Compare responses to the same prompt across model states."}
    ],
    chapters:[[0,"0:00","Motivation & Arch"],[31,"0:31","5-View WebUI & Preflight"],[71,"1:11","Per-Case Side Effects & Model Compare"],[110,"1:50","Codex Skills & VS Code"]],
    cases, benchmarks, skillGroups,
    toolkit:{
      columns:["Toolkit","Input Forms","Knowledge Types","Operations","Extensibility","GUI","Skills"],
      rows:[
        ["FastEdit (2023)","Single","Single","Edit","Fair","✗","✗"],
        ["OpenDelta (2023)","Single","Single","Inject","Fair","✗","✗"],
        ["EasyEdit (2024)","Diverse","Varied","Edit","Good","✓","✗"],
        ["EasyEdit2 (2025)","Varied","Varied","Edit","Good","✓","✗"],
        ["OpenUnlearning (2025)","Single","Varied","Unlearning","Good","✗","✗"],
        ["Know-Surgery (Ours)","Diverse","Diverse","All three","Good","✓","✓"]
      ]
    },
    agent:{
      columns:["Skills","Full","Protocol checks","Turns","Calls","Tokens","Time (s)"],
      rows:[["Without","3/6","17/24","10.2","21.3","353,865","94.1"],["With","6/6","23/24","11.0","20.5","274,027","160.5"]],
      tokenChange:"−22.6%"
    },
    startup:[
      ["Local Python (uv)",install+"\n"+launch],
      ["Docker (One Command)",docker]
    ],
    quickstart:[
      ["Get the repository",clone],
      ["Install with Python 3.11+",install],
      ["Preview the edit recipe","know-surgery operation=edit experiment=edit/demo/eiffel_tower_ft --cfg job"],
      ["Launch the 5-page bilingual WebUI",launch]
    ],
    code:{
      "CLI":cases.eiffel.reproduce,
      "Python API":[
        "from know_surgery import run_surgery",
        'config = {"operation": "edit", "experiment": "edit/demo/eiffel_tower_ft"}',
        "preview = run_surgery(config, preview=True)",
        'print(preview["resolved_config"], preview["preflight"])',
        'approved = input("Approved review_hash: ").strip()',
        "result = run_surgery(config, reviewed_config=approved)",
        'print(result["metrics"])'
      ].join("\n"),
      "Docker":docker
    },
    bibtex: [
      "@misc{liu2026knowsurgery,",
      "  title = {{"+title+"}},",
      "  author = {"+authors.join(" and ")+"},",
      "  year = {2026},",
      "  note = {Preprint},",
      "  url = {"+github+"}",
      "}"
    ].join("\n")
  };
})();
