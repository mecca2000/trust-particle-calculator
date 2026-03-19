// 配置参数
const CONFIG = {
    alpha: 1.0,    // 基础系数
    beta: 0.5,     // 评分权重
    gamma: 0.3,    // 验证权重  
    lambda: 0.1    // 衰减率
};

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
            daysAgo: inter.daysAgo
        });
    });
    
    return { total: total.toFixed(2), details: results };
}

// DOM元素引用
const tabSingle = document.getElementById('tab-single');
const tabAggregate = document.getElementById('tab-aggregate');
const singleCalculator = document.getElementById('single-calculator');
const aggregateCalculator = document.getElementById('aggregate-calculator');

// 标签切换
tabSingle.addEventListener('click', () => {
    tabSingle.classList.add('active');
    tabAggregate.classList.remove('active');
    singleCalculator.classList.add('active');
    aggregateCalculator.classList.remove('active');
});

tabAggregate.addEventListener('click', () => {
    tabSingle.classList.remove('active');
    tabAggregate.classList.add('active');
    singleCalculator.classList.remove('active');
    aggregateCalculator.classList.add('active');
});

// 单粒子计算
document.getElementById('calculate-single').addEventListener('click', () => {
    try {
        const amount = parseFloat(document.getElementById('amount').value);
        const rating = parseFloat(document.getElementById('rating').value);
        const verifications = parseInt(document.getElementById('verifications').value);
        
        const result = calculateBaseValue(amount, rating, verifications);
        document.getElementById('single-result').innerHTML = 
            `基础粒子量: <strong>${result.toFixed(2)}</strong><br>
             计算过程: ${CONFIG.alpha} × log(1 + ${amount}) × (1 + ${CONFIG.beta} × ${rating/5}) × (1 + ${CONFIG.gamma} × ${verifications})`;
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
    `;
    interactionsList.appendChild(newItem);
});

// 聚合计算
document.getElementById('calculate-aggregate').addEventListener('click', () => {
    try {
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
                         </tr>`;
        
        result.details.forEach(detail => {
            resultHTML += `
                <tr>
                    <td style="padding: 8px;">#${detail.index} (${detail.daysAgo}天前)</td>
                    <td style="padding: 8px;">${detail.baseValue}</td>
                    <td style="padding: 8px;">${detail.weight}</td>
                    <td style="padding: 8px;">${detail.weightedValue}</td>
                </tr>`;
        });
        
        resultHTML += '</table>';
        document.getElementById('aggregate-result').innerHTML = resultHTML;
        
        // 更新图表
        updateDecayChart(result.details);
        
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

// 初始化 - 添加第一个交互记录的事件监听
document.addEventListener('DOMContentLoaded', () => {
    // 确保第一个交互记录的输入框有正确的类名
    const firstItem = document.querySelector('.interaction-item');
    if (firstItem) {
        const inputs = firstItem.querySelectorAll('input');
        inputs[0].className = 'amount';
        inputs[1].className = 'rating';  
        inputs[2].className = 'verifications';
        inputs[3].className = 'days-ago';
    }
});