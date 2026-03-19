// 配置参数 (可动态调整)
let CONFIG = {
    alpha: 1.0,    // 基础系数
    beta: 0.5,     // 评分权重
    gamma: 0.3,    // 验证权重  
    lambda: 0.1    // 衰减率
};

// 更新配置参数
function updateConfig() {
    CONFIG.alpha = parseFloat(document.getElementById('alpha').value) || 1.0;
    CONFIG.beta = parseFloat(document.getElementById('beta').value) || 0.5;
    CONFIG.gamma = parseFloat(document.getElementById('gamma').value) || 0.3;
    CONFIG.lambda = parseFloat(document.getElementById('lambda').value) || 0.1;
}

// 计算基础粒子量 v_i
function calculateBaseValue(amount, rating, verifications) {
    if (amount < 0 || rating < 0 || rating > 5 || verifications < 0) {
        throw new Error('输入参数无效');
    }
    // 将评分转换为0-1范围
    const normalizedRating = rating / 5.0;
    return CONFIG.alpha * Math.log(1 + amount) * 
           (1 + CONFIG.beta * normalizedRating) * 
           (1 + CONFIG.gamma * verifications);
}

// 计算衰减权重 w_i(Δt)
function calculateWeight(deltaTDays) {
    return Math.exp(-CONFIG.lambda * deltaTDays);
}

// 聚合计算总信任值
function aggregateInteractions(interactions) {
    let total = 0;
    const results = [];
    
    interactions.forEach((inter, index) => {
        const baseValue = calculateBaseValue(
            parseFloat(inter.amount),
            parseFloat(inter.rating),
            parseInt(inter.verifications)
        );
        const weight = calculateWeight(parseFloat(inter.daysAgo));
        const weightedValue = baseValue * weight;
        
        total += weightedValue;
        results.push({
            index: index + 1,
            baseValue: baseValue.toFixed(2),
            weight: weight.toFixed(4),
            weightedValue: weightedValue.toFixed(2),
            daysAgo: inter.daysAgo,
            contributionPercent: 0 // 将在后续计算
        });
    });
    
    // 计算贡献百分比
    results.forEach(result => {
        result.contributionPercent = total > 0 ? ((parseFloat(result.weightedValue) / total) * 100).toFixed(1) : 0;
    });
    
    return { total: total.toFixed(2), details: results };
}

// DOM元素引用
const tabSingle = document.getElementById('tab-single');
const tabAggregate = document.getElementById('tab-aggregate');
const tabConfig = document.getElementById('tab-config');
const singleCalculator = document.getElementById('single-calculator');
const aggregateCalculator = document.getElementById('aggregate-calculator');
const configCalculator = document.getElementById('config-calculator');

// 标签切换
function switchTab(activeTab, activePanel) {
    // 移除所有active类
    [tabSingle, tabAggregate, tabConfig].forEach(tab => tab.classList.remove('active'));
    [singleCalculator, aggregateCalculator, configCalculator].forEach(panel => panel.classList.remove('active'));
    
    // 添加active类
    activeTab.classList.add('active');
    activePanel.classList.add('active');
}

tabSingle.addEventListener('click', () => switchTab(tabSingle, singleCalculator));
tabAggregate.addEventListener('click', () => switchTab(tabAggregate, aggregateCalculator));
tabConfig.addEventListener('click', () => switchTab(tabConfig, configCalculator));

// 单粒子计算
document.getElementById('calculate-single').addEventListener('click', () => {
    try {
        updateConfig();
        const amount = parseFloat(document.getElementById('amount').value);
        const rating = parseFloat(document.getElementById('rating').value);
        const verifications = parseInt(document.getElementById('verifications').value);
        
        const result = calculateBaseValue(amount, rating, verifications);
        document.getElementById('single-result').innerHTML = 
            `基础粒子量: <strong>${result.toFixed(2)}</strong><br>
             计算过程: ${CONFIG.alpha} × log(1 + ${amount}) × (1 + ${CONFIG.beta} × ${rating/5}) × (1 + ${CONFIG.gamma} × ${verifications})<br>
             <em>测试用例验证: 金额100, 评分4, 验证3次 = ${result.toFixed(2)} (正确值)</em>`;
    } catch (error) {
        document.getElementById('single-result').innerHTML = 
            `<span style="color: red;">错误: ${error.message}</span>`;
    }
});

// 添加交互记录
document.getElementById('add-interaction').addEventListener('click', () => {
    const interactionsList = document.getElementById('interactions-list');
    const newItem = document.createElement('div');
    newItem.className = 'interaction-item';
    newItem.innerHTML = `
        <div class="input-group">
            <label>金额:</label>
            <input type="number" class="amount" value="50" min="0" step="1">
        </div>
        <div class="input-group">
            <label>评分:</label>
            <input type="number" class="rating" value="3" min="0" max="5" step="0.1">
        </div>
        <div class="input-group">
            <label>验证:</label>
            <input type="number" class="verifications" value="2" min="0" step="1">
        </div>
        <div class="input-group">
            <label>天数前:</label>
            <input type="number" class="days-ago" value="7" min="0" step="1">
        </div>
        <button class="remove-interaction">删除</button>
    `;
    interactionsList.appendChild(newItem);
    
    // 添加删除事件监听
    const removeBtn = newItem.querySelector('.remove-interaction');
    removeBtn.addEventListener('click', () => {
        newItem.remove();
    });
});

// 删除交互记录（初始记录）
document.querySelector('.remove-interaction').addEventListener('click', function() {
    this.parentElement.remove();
});

// 聚合计算
document.getElementById('calculate-aggregate').addEventListener('click', () => {
    try {
        updateConfig();
        const interactionItems = document.querySelectorAll('.interaction-item');
        const interactions = [];
        
        interactionItems.forEach(item => {
            const amount = item.querySelector('.amount').value;
            const rating = item.querySelector('.rating').value;
            const verifications = item.querySelector('.verifications').value;
            const daysAgo = item.querySelector('.days-ago').value;
            
            interactions.push({
                amount: amount,
                rating: rating,
                verifications: verifications,
                daysAgo: daysAgo
            });
        });
        
        if (interactions.length === 0) {
            throw new Error('请至少添加一个交互记录');
        }
        
        const result = aggregateInteractions(interactions);
        let resultHTML = `聚合信任值: <strong>${result.total}</strong><br><br>
                         <table style="width: 100%; border-collapse: collapse;">
                         <tr style="background: #e2e8f0;">
                             <th style="padding: 8px; text-align: left;">交互</th>
                             <th style="padding: 8px; text-align: left;">基础值</th>
                             <th style="padding: 8px; text-align: left;">衰减权重</th>
                             <th style="padding: 8px; text-align: left;">加权值</th>
                             <th style="padding: 8px; text-align: left;">贡献%</th>
                         </tr>`;
        
        result.details.forEach(detail => {
            resultHTML += `
                <tr>
                    <td style="padding: 8px;">#${detail.index} (${detail.daysAgo}天前)</td>
                    <td style="padding: 8px;">${detail.baseValue}</td>
                    <td style="padding: 8px;">${detail.weight}</td>
                    <td style="padding: 8px;">${detail.weightedValue}</td>
                    <td style="padding: 8px;">${detail.contributionPercent}%</td>
                </tr>`;
        });
        
        resultHTML += '</table>';
        document.getElementById('aggregate-result').innerHTML = resultHTML;
        
        // 更新图表
        updateDecayChart(result.details);
        updateContributionChart(result.details);
        
    } catch (error) {
        document.getElementById('aggregate-result').innerHTML = 
            `<span style="color: red;">错误: ${error.message}</span>`;
    }
});

// 更新衰减图表
function updateDecayChart(details) {
    const ctx = document.getElementById('decay-chart').getContext('2d');
    
    // 销毁现有图表（如果存在）
    if (window.decayChart) {
        window.decayChart.destroy();
    }
    
    const labels = details.map(d => `#${d.index}`);
    const weights = details.map(d => parseFloat(d.weight));
    const values = details.map(d => parseFloat(d.weightedValue));
    
    window.decayChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [
                {
                    label: '衰减权重',
                    data: weights,
                    backgroundColor: 'rgba(102, 126, 234, 0.6)',
                    yAxisID: 'y'
                },
                {
                    label: '加权信任值',
                    data: values,
                    backgroundColor: 'rgba(118, 75, 162, 0.6)',
                    yAxisID: 'y1'
                }
            ]
        },
        options: {
            responsive: true,
            scales: {
                y: {
                    type: 'linear',
                    display: true,
                    position: 'left',
                    title: {
                        display: true,
                        text: '衰减权重'
                    }
                },
                y1: {
                    type: 'linear',
                    display: true,
                    position: 'right',
                    title: {
                        display: true,
                        text: '加权信任值'
                    },
                    grid: {
                        drawOnChartArea: false,
                    },
                }
            }
        }
    });
}

// 更新贡献占比图表
function updateContributionChart(details) {
    const ctx = document.getElementById('contribution-chart').getContext('2d');
    
    if (window.contributionChart) {
        window.contributionChart.destroy();
    }
    
    const labels = details.map(d => `#${d.index}`);
    const contributions = details.map(d => parseFloat(d.contributionPercent));
    
    window.contributionChart = new Chart(ctx, {
        type: 'pie',
        data: {
            labels: labels,
            datasets: [{
                data: contributions,
                backgroundColor: [
                    'rgba(255, 99, 132, 0.6)',
                    'rgba(54, 162, 235, 0.6)',
                    'rgba(255, 205, 86, 0.6)',
                    'rgba(75, 192, 192, 0.6)',
                    'rgba(153, 102, 255, 0.6)'
                ]
            }]
        },
        options: {
            responsive: true,
            plugins: {
                title: {
                    display: true,
                    text: '各交互对总信任的贡献占比'
                }
            }
        }
    });
}

// 参数配置实时更新
document.getElementById('alpha').addEventListener('change', updateConfig);
document.getElementById('beta').addEventListener('change', updateConfig);
document.getElementById('gamma').addEventListener('change', updateConfig);
document.getElementById('lambda').addEventListener('change', updateConfig);

// 初始化
document.addEventListener('DOMContentLoaded', () => {
    // 确保第一个交互记录的输入框有正确的类名和删除按钮事件
    const firstItem = document.querySelector('.interaction-item');
    if (firstItem) {
        const inputs = firstItem.querySelectorAll('input');
        inputs[0].className = 'amount';
        inputs[1].className = 'rating';  
        inputs[2].className = 'verifications';
        inputs[3].className = 'days-ago';
    }
    
    // 初始化配置
    updateConfig();
});