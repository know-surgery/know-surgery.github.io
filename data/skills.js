/* Keep skill identifiers stable across languages and repository links. */
window.KSSkillHelp = {
  "setup-env": [
    ["Check the environment", "Check Python packages, devices and cached models before the first run on a machine."],
    ["检查运行环境", "首次运行前，检查 Python 依赖、可用设备和已缓存的模型。"]
  ],
  "inspect-repo": [
    ["Check coverage", "Find registered models, datasets and recipes when choosing a supported workflow."],
    ["查看支持范围", "查看已注册的模型、数据集和实验配置，选择适合的工作流程。"]
  ],
  "plan-surgery": [
    ["Plan a knowledge update", "Choose the operation, model, data, methods and case budget. Review the plan before committing GPU time."],
    ["规划知识更新", "选择操作、模型、数据和方法，确定样例数量。使用 GPU 前先核对方案。"]
  ],
  "normalize-knowledge": [
    ["Prepare raw records", "Convert notes or structured records into consistent inputs for an update."],
    ["整理原始记录", "把笔记或结构化记录转换为格式统一的知识更新输入。"]
  ],
  "build-cases": [
    ["Build evaluation cases", "Pair the intended change with prompts that test for unintended changes."],
    ["构建评测样例", "为每个更新目标设计探针，检查是否意外改变了其他知识。"]
  ],
  "add-multimodal-case": [
    ["Prepare image–text inputs", "Check image references and pair each image with text targets and probes."],
    ["准备图文输入", "检查图片引用，为每张图片配上文本目标和验证探针。"]
  ],
  "run-inject": [
    ["Inject knowledge", "Run a reviewed injection recipe and check both acquisition and retention."],
    ["注入知识", "按已核对的配置执行知识注入，检查新知识的习得情况和旧知识的保留情况。"]
  ],
  "run-edit": [
    ["Edit a fact", "Target a specific association and test whether nearby facts also changed."],
    ["编辑事实", "修改指定的知识关联，检查相近事实是否也发生了变化。"]
  ],
  "run-unlearn": [
    ["Evaluate unlearning", "Compare forget and retain responses after a targeted unlearning run."],
    ["评测知识遗忘", "执行定向遗忘后，对比模型在遗忘集和保留集上的回答。"]
  ],
  "smoke-test": [
    ["Try a small sample", "Check a few cases for model loading and saved outputs before scaling up."],
    ["小样本试运行", "扩大实验规模之前，先用少量样例检查模型加载和结果保存是否正常。"]
  ],
  "batch-sweep": [
    ["Prepare a sweep", "Turn a reviewed plan into commands for each method and random seed."],
    ["准备批量实验", "根据已核对的方案，为每种方法和每个随机种子生成对应的命令。"]
  ],
  "aggregate-results": [
    ["Collect results", "Gather measurements from saved runs with their source and checkpoint locations."],
    ["汇总结果", "收集已保存的评测指标，并记录各项结果的来源和模型检查点位置。"]
  ],
  "compare-methods": [
    ["Check comparability", "Compare results after checking the data, evaluation protocol and run budgets."],
    ["比较不同方法", "核对数据、评测流程和运行预算，确认实验结果可以相互比较。"]
  ],
  "generate-report": [
    ["Write a report", "Summarize recorded outcomes, including missing measurements and limitations."],
    ["撰写报告", "汇总实测结果，说明缺失的指标和实验局限。"]
  ],
  "reproduce-run": [
    ["Reconstruct a run", "Recover the inputs and command behind a saved result before repeating it."],
    ["复现实验", "从已有结果中找出当时使用的输入和命令，再按相同配置运行。"]
  ],
  "add-model": [
    ["Register a checkpoint", "Check the configuration and layer mapping for a new local or hosted model."],
    ["注册新模型", "检查本地或托管模型的配置和层映射。"]
  ],
  "add-dataset": [
    ["Register a dataset", "Map new records to a supported data format and validate the configuration."],
    ["注册数据集", "将新记录转换为支持的数据格式，并验证配置。"]
  ],
  "debug-ui": [
    ["Trace a WebUI issue", "Inspect a mismatch between a WebUI action and the corresponding CLI recipe."],
    ["排查界面问题", "检查工作台操作与对应命令行配置之间的差异。"]
  ],
  "release-checklist": [
    ["Prepare a release", "Check package contents, documentation and public artifacts before distribution."],
    ["准备发布", "发布前检查安装包内容、文档和公开文件。"]
  ]
};
